import React, { useState, useCallback } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Text,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Updates from "expo-updates";
import { ThemedText } from "@/components/themed-text";
import { KokioLoader } from "@/components/kokio-loader/kokio-loader";
import { Button, ButtonRow } from "@/components/ui/button";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { useToast } from "@/providers/toast-context";
import { AuthError } from "@/lib/auth/errors";
import { useWalletDeployment, MissingSignupDataError } from "@/features/wallet/hooks/use-wallet-deployment";
import { logger } from '@/lib/logger';
import SignupRequiredModal from "@/components/ui/signup-required-modal";
import { MAX_POPUP_WIDTH } from "@/lib/constants/layout";

interface WalletSetupModalProps {
  visible: boolean;
  onClose: () => void;
  onContinue: () => void;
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
  },
  contentContainerWrapper: {
    flex: 1,
    justifyContent: "center",
  },
  contentContainer: {
    width: "80%",
    maxWidth: MAX_POPUP_WIDTH,
    borderRadius: 20,
    paddingTop: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 16,
  },
  description: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 48,
  },
  buttonContainer: {
    marginTop: 28,
    padding: 16,
  },
  loadingContainer: {
    paddingBottom: 16,
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 16,
    textAlign: "center",
    marginTop: 16,
    lineHeight: 22,
  },
  errorContainer: {
    paddingBottom: 16,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  errorIcon: {
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
  },
  errorDescription: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 24,
  },
});

const WalletSetupModal: React.FC<WalletSetupModalProps> = ({
  visible,
  onClose,
  onContinue,
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const [isLoading, setIsLoading] = useState(false);
  const [showSubmitted, setShowSubmitted] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const [showSignupPrompt, setShowSignupPrompt] = useState(false);
  const modalRef = React.useRef<React.ComponentRef<typeof Modal>>(null);
  // const modalRef = React.useRef<Modal>(null);
  const { deployDeviceWallet } = useWalletDeployment();
  const { showMessage } = useToast();
  const textColor = colors.text;
  const foregroundColor = colors.foreground;

  const handleContinue = useCallback(async () => {
    setIsLoading(true);
    setShowRetry(false);

    try {
      const result = await deployDeviceWallet();
      if (result.status === 'already_deployed') {
        // Already confirmed on-chain right now - nothing more to show,
        // close straight back to checkout with the device wallet selected.
        onContinue();
        return;
      }
      setShowSubmitted(true);
    } catch (err: unknown) {
      if (err instanceof MissingSignupDataError) {
        setShowSignupPrompt(true);
        return;
      }
      logger.error('WALLET_DEPLOYMENT_FAILED', { err });
      const message = err instanceof AuthError
        ? err.userMessage
        : err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.';
      showMessage(message, 'error');
      setShowRetry(true);
    } finally {
      setIsLoading(false);
    }
  }, [deployDeviceWallet, onContinue, showMessage]);

  const handleClose = useCallback(() => {
    setIsLoading(false);
    setShowSubmitted(false);
    setShowRetry(false);
    setShowSignupPrompt(false);
    onClose();
  }, [onClose]);

  // Step-up only signs an already-registered user back in — it can't help
  // someone who never completed passkey signup. Relaunching restarts the JS
  // context from scratch, which is what actually gets them back in front of
  // the auth modal (it auto-expands on mount whenever state.authenticated is
  // still false).
  const handleRelaunch = useCallback(() => {
    handleClose();
    Updates.reloadAsync().catch((err) => {
      logger.error('APP_RELOAD_FAILED', { err });
    });
  }, [handleClose]);

  const initialContent = (
    <>
      <ThemedText bold style={[styles.title, { color: textColor }]}>
        Kokio Wallet
      </ThemedText>

      <Text style={[styles.description, { color: foregroundColor }]}>
        Press &quot;Continue&quot; to set up the Kokio wallet.
      </Text>

      <ButtonRow style={styles.buttonContainer}>
        <Button variant="outlined" onPress={handleClose}>Later</Button>
        <Button onPress={handleContinue}>Continue</Button>
      </ButtonRow>
    </>
  );

  const loadingContent = (
    <View style={styles.loadingContainer}>
      <KokioLoader size={96} accessibilityLabel="Requesting wallet" />
      <Text style={[styles.loadingText, { color: foregroundColor }]}>
        Requesting wallet...
      </Text>
    </View>
  );

  const retryContent = (
    <>
      <View style={styles.errorContainer}>
        <Ionicons
          name="alert-circle"
          size={60}
          color={colors.destructive}
          style={styles.errorIcon}
        />
        <ThemedText bold style={[styles.errorTitle, { color: textColor }]}>
          Wallet Creation Failed
        </ThemedText>
        <Text style={[styles.errorDescription, { color: foregroundColor }]}>
          Wallet creation failed. Please try again.
        </Text>
      </View>

      <ButtonRow style={styles.buttonContainer}>
        <Button variant="outlined" onPress={handleClose}>Cancel</Button>
        <Button onPress={handleContinue}>Retry</Button>
      </ButtonRow>
    </>
  );

  const handleSubmittedDone = useCallback(() => {
    setShowSubmitted(false);
    onContinue();
  }, [onContinue]);

  const submittedContent = (
    <View style={styles.errorContainer}>
      <Ionicons
        name="time-outline"
        size={60}
        color={colors.primary}
        style={styles.errorIcon}
      />
      <ThemedText bold style={[styles.errorTitle, { color: textColor }]}>
        Wallet request submitted
      </ThemedText>
      <Text style={[styles.errorDescription, { color: foregroundColor }]}>
        This can take a few minutes to complete on-chain. Feel free to keep browsing in the meantime.
      </Text>
      <ButtonRow style={[styles.buttonContainer, { marginTop: 20 }]}>
        <Button size="medium" onPress={handleSubmittedDone}>Got it</Button>
      </ButtonRow>
    </View>
  );

  const renderContent = () => {
    if (isLoading) return loadingContent;
    if (showRetry) return retryContent;
    if (showSubmitted) return submittedContent;
    return initialContent;
  };

  if (showSignupPrompt) {
    return <SignupRequiredModal visible={visible} onRelaunch={handleRelaunch} />;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
      ref={modalRef}
    >
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: colors.walletModalBackground }]}>
          <KeyboardAvoidingView
            style={[styles.contentContainerWrapper]}
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
          >
            <View
              style={[
                styles.contentContainer,
                { backgroundColor: colors.popover },
              ]}
            >
              {renderContent()}
            </View>
          </KeyboardAvoidingView>
        </View>
      </View>
    </Modal>
  );
};


export default WalletSetupModal;
