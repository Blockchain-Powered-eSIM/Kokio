import { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import * as SecureStore from "expo-secure-store";
import { DEVICE_WALLET_ADDRESS_KEY } from "@/lib/storage/keys";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetBackdropProps,
  BottomSheetView,
} from "@gorhom/bottom-sheet";
import { useBottomInset } from "@/hooks/use-bottom-inset";
import { useContentFrame } from "@/hooks/use-content-width";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { isAccountDeletedCached, subscribeAccountDeleted } from '@/lib/auth/account-deleted';
import { useAuthRelay } from "@/hooks/use-auth-relayer";
import { useIsReturningUser } from "../hooks/use-is-returning-user";
import { createStyles } from "../authentication-modal-styles";
import { ThemedText } from "@/components/themed-text";
import { useKokio } from "@/hooks/use-kokio";
import { BlurView } from "expo-blur";
import { Easing } from "react-native-reanimated";
import { useTheme } from "@/providers/theme-context";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import { logger } from '@/lib/logger';
import { Button } from "@/components/ui/button";

import { KokioLoader } from "@/components/kokio-loader/kokio-loader";
import { BOX_W, PAIR_LEFT, PAIR_RIGHT, PAIR_TOP } from "@/components/kokio-loader/keyframes";

// kokio-mascot.png is trimmed to the drawing's edges: 360x345.
const MASCOT_ASPECT = 345 / 360;

type AuthMode = "choice" | "authenticating" | "error";

export function AuthenticationModal() {
  const { isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bottomInset = useBottomInset(20);
  // Mounted at the root, outside the tabs' width cap and safe-area padding, so the sheet lines up with the page itself.
  const safeArea = useSafeAreaInsets();
  const frame = useContentFrame();
  const sideMargins = { marginLeft: frame.left, marginRight: useWindowDimensions().width - frame.left - frame.width };

  const [chosenMode, setMode] = useState<AuthMode>("choice");
  const [accountDeleted, setAccountDeleted] = useState(isAccountDeletedCached());
  const [localError, setLocalError] = useState("");
  // The mascot is drawn exactly as wide as the "Kokio" label under it, measured so it follows the text size setting.
  const [brandWidth, setBrandWidth] = useState(56);
  const sheetRef = useRef<BottomSheet>(null);

  const { state, loginWithPasskey, signUpWithPasskey, recoverWithPasskey, clearError } =
    useAuthRelay();
  // An error from the auth provider always shows, whatever this sheet was doing.
  const mode: AuthMode = state.error ? "error" : chosenMode;

  // The sheet stays mounted for the app's lifetime, so the mode left by the last attempt (say "authenticating")
  // would show again when it reopens on logout. Reset it when the user is signed out.
  const [wasAuthenticated, setWasAuthenticated] = useState(state.authenticated);
  if (wasAuthenticated !== state.authenticated) {
    setWasAuthenticated(state.authenticated);
    if (!state.authenticated) {
      setMode("choice");
      setLocalError("");
    }
  }
  const { kokio, setupKokioRegistration, setupKokioRecovery, clearKokioUser } =
    useKokio();
  
  const resetErrors = useCallback(() => {
    clearError();
    setLocalError("");
  }, [clearError]);

  // Cancel and a tap outside: back to the first screen, sheet closed.
  const cancel = () => {
    resetErrors();
    setMode("choice");
    sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
  };

  const isReturningUser = useIsReturningUser(kokio.deviceWalletAddress);

  useEffect(() => subscribeAccountDeleted(setAccountDeleted), []);

  const renderBackdrop = (props: BottomSheetBackdropProps) => (
    <BottomSheetBackdrop
      {...props}
      appearsOnIndex={1}
      disappearsOnIndex={-1}
      // A tap outside works like Cancel, except while signing in, when Cancel is off too.
      pressBehavior={mode === "authenticating" ? "none" : "close"}
      onPress={cancel}
    >
      <BlurView
        intensity={100}
        tint={isDark ? "systemChromeMaterialDark" : "systemChromeMaterial"}
        blurMethod="none"
        style={{ flex: 1, overflow: "hidden" }}
      />
    </BottomSheetBackdrop>
  );

  const handleNewUser = useCallback(async () => {
    resetErrors();
    setMode("authenticating");
    let succeeded = false;
    try {
      const data = await signUpWithPasskey({});
      logger.debug('AUTH_SIGNUP_RESULT', data ? { deviceWalletAddress: data.deviceWalletAddress } : null);
      if (data) {
        await setupKokioRegistration(
          data.deviceWalletAddress,
          data.deviceUniqueIdentifier,
          data.credentialId,
          data.publicKeyX,
          data.publicKeyY,
          data.rawSalt ?? ""
        );
        succeeded = true;
        sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
      }
    } catch (e) {
      logger.error('AUTH_SIGNUP_FAILED', { err: e });
    } finally {
      if (!succeeded) setMode("error");
    }
  }, [signUpWithPasskey, setupKokioRegistration, resetErrors]);

  const handleExistingUser = useCallback(async () => {
    resetErrors();
    setMode("authenticating");
    let succeeded = false;
    try {
      const effectiveAddress =
        kokio.deviceWalletAddress ||
        (await SecureStore.getItemAsync(DEVICE_WALLET_ADDRESS_KEY));
      logger.debug('AUTH_EXISTING_PATH', { path: effectiveAddress ? 'login' : 'recover' });

      if (effectiveAddress) {
        const result = await loginWithPasskey();
        logger.debug('AUTH_LOGIN_RESULT', { result });
        if (result === "success") {
          succeeded = true;
          sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
        } else if (result === "no-credential") {
          // Passkey deleted — fall back to recovery
          await clearKokioUser();
          resetErrors();
          const recovered = await recoverWithPasskey();
          if (recovered && recovered !== "cancelled") {
            await setupKokioRecovery(
              recovered.deviceWalletAddress,
              recovered.credentialId
            );
            succeeded = true;
            sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
          }
        }
      } else {
        let recovered = await recoverWithPasskey();
        logger.debug('AUTH_RECOVER_RESULT', { recovered });
        // Retry once on a failure, but not when the user cancelled the prompt.
        if (recovered === null) {
          recovered = await recoverWithPasskey();
          logger.debug('AUTH_RECOVER_RESULT', { recovered });
        }
        if (recovered && recovered !== "cancelled") {
          await setupKokioRecovery(
            recovered.deviceWalletAddress,
            recovered.credentialId
          );
          succeeded = true;
          sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
        } else if (recovered === null) {
          // No discoverable Kokio passkey on this device: it never registered,
          // or the passkey was deleted from the password manager.
          setLocalError(
            "No Kokio passkey found on this device. Tap New User to create an account."
          );
        }
      }
    } catch (e) {
      logger.error('AUTH_LOGIN_FAILED', { err: e });
    } finally {
      if (!succeeded) setMode("error");
    }
  }, [
    loginWithPasskey,
    recoverWithPasskey,
    kokio,
    setupKokioRecovery,
    clearKokioUser,
    resetErrors,
  ]);

  useEffect(() => {
    if (state.authenticated) {
      sheetRef.current?.close({ duration: 250, easing: Easing.out(Easing.quad) });
    } else {
      clearError();
      sheetRef.current?.expand({ duration: 250, easing: Easing.in(Easing.quad) });
    }
  }, [state.authenticated, clearError]);

  // While signing in or checking the device, the header mascot hops instead of a spinner showing here.
  const busy = mode === "authenticating" || (!accountDeleted && isReturningUser === null);
  // Scaled so the hopping pair is exactly as wide as the static mascot, and placed where the image was.
  const loaderSize = (brandWidth * BOX_W) / (PAIR_RIGHT - PAIR_LEFT);
  const loaderScale = loaderSize / BOX_W;

  const loadingContent = (
    <View style={styles.loadingContainer}>
      {mode === "authenticating" && (
        <ThemedText style={[styles.loadingText, { color: colors.foreground }]}>
          Authenticating...
        </ThemedText>
      )}
    </View>
  );

  return (
    <BottomSheet
      ref={sheetRef}
      enableDynamicSizing
      // On a short screen, such as a flip phone's cover screen, the sheet grows to the top; keep it below the status bar.
      topInset={safeArea.top}
      backdropComponent={renderBackdrop}
      handleComponent={null}
      enablePanDownToClose={false}
      animateOnMount={true}
      style={[{ flex: 1 }, sideMargins]}
      backgroundStyle={styles.sheetBackground}
    >
      <BottomSheetView style={[styles.sheetContent, { paddingBottom: bottomInset }]}>
        <View style={{ width: brandWidth, height: brandWidth * MASCOT_ASPECT }}>
          {busy ? (
            <KokioLoader
              size={loaderSize}
              accessibilityLabel="Signing in"
              style={{ position: "absolute", left: -PAIR_LEFT * loaderScale, top: -PAIR_TOP * loaderScale }}
            />
          ) : (
            <Image
              source={require("@/assets/images/kokio-mascot.png")}
              style={{ width: brandWidth, height: brandWidth * MASCOT_ASPECT }}
            />
          )}
        </View>
        <ThemedText style={styles.brand} onLayout={(e) => setBrandWidth(e.nativeEvent.layout.width)}>
          Kokio
        </ThemedText>
        <ThemedText style={styles.title}>
          {accountDeleted ? "Account Deleted" : "Authentication Required"}
        </ThemedText>

        {accountDeleted ? (
          <>
            <ThemedText style={styles.body}>
              This account has been deleted and cannot be restored. If the Kokio passkey
              is still on this device, remove it from the password manager: it no longer
              grants access to anything.
            </ThemedText>
            <ThemedText style={styles.body}>
              To use Kokio again, create a new account. This generates a new passkey and a
              new wallet.
            </ThemedText>

            {mode === "authenticating" ? (
              loadingContent
            ) : (
              <View style={styles.loginButtonRow}>
                {/* handleNewUser — not signUpWithPasskey directly: it supplies the
                    {} argument and runs setupKokioRegistration, and its success path
                    clears the deleted flag via clearAccountDeleted(). */}
                <Button variant="commit" onPress={handleNewUser}>Create New Account</Button>
              </View>
            )}
          </>
        ) : (
          <>
            <ThemedText style={styles.body}>
              {mode === "authenticating"
                ? "Verifying identity…"
                : isReturningUser === null
                ? "Checking this device…"
                : isReturningUser
                ? "Log in to continue"
                : "Choose how to get started"}
            </ThemedText>

            {mode === "authenticating" || isReturningUser === null ? (
              loadingContent
            ) : isReturningUser ? (
              <View style={styles.loginButtonRow}>
                <Button variant="commit" onPress={handleExistingUser}>Log In</Button>
              </View>
            ) : (
              <View style={styles.buttonStack}>
                <Button variant="commit" onPress={handleNewUser}>New User</Button>
                <Button variant="outlined" onPress={handleExistingUser}>Existing User</Button>
              </View>
            )}
          </>
        )}

        {mode === "error" && !!(localError || state.error) && (
          <Text style={styles.errorText}>{localError || state.error}</Text>
        )}

        <Pressable
          disabled={mode === "authenticating"}
          onPress={cancel}
          accessibilityRole="button"
          style={styles.cancel}
        >
          <ThemedText style={styles.cancelText}>Cancel</ThemedText>
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
}
