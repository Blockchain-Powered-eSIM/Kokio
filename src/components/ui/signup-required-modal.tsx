import React from "react";
import { Modal, View, StyleSheet } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "./button";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";

interface SignupRequiredModalProps {
  visible: boolean;
  onRelaunch: () => void;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    paddingTop: 0,
  },
  modalContainer: {
    alignItems: "center",
    width: "100%",
    flex: 1,
    justifyContent: "center",
    backgroundColor: colors.walletModalBackground,
  },
  contentContainer: {
    width: "80%",
    borderRadius: 20,
    paddingTop: 32,
    backgroundColor: colors.popover,
  },
  signupPromptContainer: {
    paddingBottom: 24,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
  },
  button: {
    marginTop: 20,
  },
});

// Same "Please sign-up to proceed" prompt used at checkout (WalletSetupModal's
// signupPromptContent) — extracted so Create Wallet can show it as a popup
// too, instead of a full-screen takeover.
const SignupRequiredModal: React.FC<SignupRequiredModalProps> = ({ visible, onRelaunch }) => {
  const styles = useThemedStyles(createStyles);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onRelaunch}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={styles.contentContainer}>
            <View style={styles.signupPromptContainer}>
              <ThemedText bold style={styles.errorTitle}>
                Please sign-up to proceed
              </ThemedText>
              <Button size="medium" onPress={onRelaunch} style={styles.button}>
                Let&apos;s go
              </Button>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default SignupRequiredModal;
