import React, { useCallback } from "react";
import {
  View,
  StyleSheet,
  Image,
} from "react-native";
import { useRouter } from "expo-router";
import _isNull from "lodash/isNull";
import NetInfo from "@react-native-community/netinfo";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { useToast } from "@/providers/toast-context";
import { leaveOfflineScreen, setSkipNextOfflineRedirect } from "./offline-redirect";

const createStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: 142,
    height: 33,
    marginBottom: 54,
    marginTop: 21,
    resizeMode: "contain",
  },
  heading: {
    color: colors.text,
    fontSize: 35,
    textAlign: "center",
    marginBottom: 12,
    lineHeight: 36,
  },
  description: {
    color: colors.text,
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 56,
  },
  illustration: {
    width: 319,
    height: 326,
    marginTop: 46,
    marginBottom: 40,
  },
  button: {
    marginHorizontal: 56,
  },
  firstButton: {
    marginBottom: 16,
  },
});

const OfflineScreen: React.FC = () => {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { showMessage } = useToast();

  const handleRetry = useCallback(async () => {
    const state = await NetInfo.refresh();

    // Handle null state (network status still being determined)
    if (_isNull(state.isInternetReachable)) {
      return;
    }

    const isOnline = !!state.isConnected && !!state.isInternetReachable;

    if (isOnline) {
      leaveOfflineScreen(router);
    } else {
      showMessage("Still offline. Please check the internet connection.", "error");
    }
  }, [router, showMessage]);

  const handleContinue = useCallback(() => {
    setSkipNextOfflineRedirect(true);
    leaveOfflineScreen(router);
  }, [router]);

  return (
    <View style={styles.container}>
      <Image
        source={require("@/assets/images/kokio.png")}
        style={styles.logo}
      />

      <ThemedText style={styles.heading} bold>
        No internet connection
      </ThemedText>

      <ThemedText style={styles.description} variant="sm">
        A connection is needed to purchase and install an eSIM or make
        wallet transactions. The rest of the app still works, with limited
        features.
      </ThemedText>

      <Image
        source={require("@/assets/images/nonetwork.png")}
        style={styles.illustration}
        resizeMode="contain"
      />

      <Button onPress={handleRetry} style={[styles.button, styles.firstButton]}>Retry Connection</Button>
      <Button variant="outlined" onPress={handleContinue} style={styles.button}>Continue to App</Button>
    </View>
  );
};


export default OfflineScreen;
