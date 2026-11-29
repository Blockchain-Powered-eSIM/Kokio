import React, { useEffect } from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withRepeat,
} from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { useThemeColor } from "@/hooks/use-theme-color";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import { useBottomInset } from "@/hooks/use-bottom-inset";
import type { Palette } from "@/theme/colors";

interface CheckoutSuccessModalProps {
  visible: boolean;
  loading?: boolean;
  onClose?: () => void;
  /** `processing` and `confirming` are for an order still going when checkout stopped waiting. */
  variant?: "install" | "topup" | "processing" | "confirming";
  onInstallESIM?: () => void;
  /** Goes to Orders; used by every variant except `install`. */
  onDone?: () => void;
  /** Label of the plan just purchased, e.g. "United Arab Emirates · 7 Days · 1GB" — topup variant only. */
  topupFromLabel?: string;
  /** Label of the existing eSIM the top-up was applied to — topup variant only. */
  topupToLabel?: string;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    paddingTop: 0,
  },
  modalContainer: {
    paddingHorizontal: 16,
    alignItems: "center",
    width: "100%",
    flex: 1,
  },
  contentContainerWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  contentContainer: {
    width: "80%",
    borderRadius: 20,
    padding: 24,
    paddingTop: 32,
  },
  loadingContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 24,
    lineHeight: 22,
  },
  loadingSubText: {
    fontSize: 16,
    textAlign: "center",
    lineHeight: 22,
  },
  successIcon: {
    borderRadius: 24,
    position: "absolute",
    top: -22,
    right: 30,
    zIndex: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  installButton: {
    borderRadius: 32,
    paddingVertical: 12,
    paddingHorizontal: 32,
    width: "100%",
  },
  installButtonText: {
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
});

type Variant = NonNullable<CheckoutSuccessModalProps["variant"]>;

// `message` is set only where the text is fixed; install and topup build theirs below.
const CHECKOUT_POPUP_TEXT: Record<Variant, { title: string; message?: string; button: string }> = {
  install:    { title: "Transaction Successful", button: "Install eSIM" },
  topup:      { title: "Top-up Successful", button: "Done" },
  processing: {
    title:   "Payment Received",
    message: "Your eSIM is still being prepared and will appear in Orders shortly.",
    button:  "Go to Orders",
  },
  confirming: {
    title:   "Confirming Payment",
    message: "We're still confirming your payment. Check Orders for the result.",
    button:  "Go to Orders",
  },
};

const CheckoutSuccessModal: React.FC<CheckoutSuccessModalProps> = ({
  visible,
  loading = false,
  onClose = () => {},
  variant = "install",
  onInstallESIM,
  onDone,
  topupFromLabel,
  topupToLabel,
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  // Same inset as the checkout's BottomActionBar, so this button covers the Pay button exactly.
  const bottomInset = useBottomInset();
  const textColor = useThemeColor({}, "text");

  const scale = useSharedValue(0);

  useEffect(() => {
    if (visible && !loading) {
      scale.value = withSequence(
        withTiming(1.2, { duration: 300 }),
        withTiming(1, { duration: 200 }),
        withRepeat(
          withSequence(
            withTiming(1.1, { duration: 800 }),
            withTiming(1, { duration: 800 })
          ),
          -1,
          true
        )
      );
    } else {
      scale.value = 0;
    }
  }, [visible, loading, scale]);

  const animatedIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const loadingContent = (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size={90} color={colors.highlight} />
      <ThemedText style={styles.loadingText}>Placing your order.</ThemedText>
      <ThemedText style={styles.loadingSubText}>
        Do not go back or close the app while loading...
      </ThemedText>
    </View>
  );

  const popup = CHECKOUT_POPUP_TEXT[variant];
  const isConfirming = variant === "confirming";

  const successContent = (
    <>
      <Animated.View style={[styles.successIcon, animatedIconStyle]}>
        <Ionicons
          name={isConfirming ? "alert-circle" : "checkmark-circle"}
          size={42}
          color={isConfirming ? colors.warning : colors.success}
        />
      </Animated.View>

      <ThemedText bold style={[styles.title, { color: textColor }]}>
        {popup.title}
      </ThemedText>

      {popup.message ? (
        <ThemedText style={[styles.subtitle, { color: textColor }]}>{popup.message}</ThemedText>
      ) : variant === "topup" ? (
        <ThemedText style={[styles.subtitle, { color: textColor }]}>
          {`Top-up of ${topupFromLabel ?? "your new plan"} is applied to ${topupToLabel ?? "your eSIM"}.`}
        </ThemedText>
      ) : (
        <>
          <ThemedText style={[styles.subtitle, { color: textColor }]}>
            It&#39;s now time to install your newly purchased eSIM.
          </ThemedText>

          <ThemedText style={styles.description}>
            If you are not abroad yet, no worries, the eSIM will only activate
            once connected to your destination network.
          </ThemedText>
        </>
      )}
    </>
  );

  const actionButton = (
    <TouchableOpacity
      style={[styles.installButton, { backgroundColor: colors.ctaBackground, marginBottom: bottomInset }]}
      onPress={variant === "install" ? onInstallESIM : onDone}
    >
      <ThemedText style={[styles.installButtonText, { color: colors.ctaForeground }]}>
        {popup.button}
      </ThemedText>
    </TouchableOpacity>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.walletModalBackground }]}>
          <View style={styles.contentContainerWrapper}>
            <View style={[styles.contentContainer, { backgroundColor: colors.contentBackground }]}>
              {loading ? loadingContent : successContent}
            </View>
          </View>

          {!loading && actionButton}
        </View>
      </View>
    </Modal>
  );
};


export default CheckoutSuccessModal;
