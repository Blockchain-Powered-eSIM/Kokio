import { useCallback, useState } from "react";
import { KokioLoader } from "@/components/kokio-loader/kokio-loader";
import {
  Modal,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useAuthRelay } from "@/hooks/use-auth-relayer";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import type { Palette } from "@/theme/colors";
import { PASSKEY_LABEL } from "@/lib/constants/app";
import { MAX_POPUP_WIDTH } from "@/lib/constants/layout";
import { Button, ButtonRow } from "@/components/ui/button";

const createStyles = (colors: Palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlayMedium,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
  },
  card: {
    width: "100%",
    maxWidth: MAX_POPUP_WIDTH,
    backgroundColor: colors.background,
    borderRadius: 20,
    paddingTop: 28,
    paddingHorizontal: 24,
    paddingBottom: 0,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    fontFamily: "Lexend-SemiBold",
    textAlign: "center",
    marginBottom: 16,
  },
  body: {
    fontSize: 14,
    color: colors.foreground,
    fontFamily: "Lexend-Light",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  error: {
    fontSize: 13,
    color: colors.destructive,
    fontFamily: "Lexend-Light",
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 20,
    marginTop: 4,
  },
  loadingText: {
    color: colors.foreground,
    fontSize: 14,
    fontFamily: "Lexend-Light",
  },
  buttonRow: {
    marginTop: 4,
    padding: 16,
  },
});

const OPERATION_LABELS: Record<string, string> = {
  'POST /order':             'Place Order',
  'POST /topup':             'Top Up Wallet',
  'POST /wallet':            'Set Up Wallet',
  'GET /wallet':             'Access Wallet',
  'POST /esim':              'Activate eSIM',
  'POST /auth/stepup':       'Authentication Required',
};

function friendlyOperation(raw: string | undefined): string {
  if (!raw) return 'Authentication Required';
  if (OPERATION_LABELS[raw]) return OPERATION_LABELS[raw];
  const path = raw.split(' ')[1] ?? '';
  if (path.includes('/order'))  return 'Place Order';
  if (path.includes('/topup'))  return 'Top Up Wallet';
  if (path.includes('/wallet')) return 'Wallet Access';
  if (path.includes('/esim'))   return 'Activate eSIM';
  return 'Authentication Required';
}

export function StepUpPromptModal() {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const { isDark } = useTheme();
  const { stepUpVisible, stepUpHint, stepUpError, stepUp, dismissStepUp } =
    useAuthRelay();
  const [loading, setLoading] = useState(false);

  const operationLabel = friendlyOperation(stepUpHint?.operationName);

  const handleConfirm = useCallback(async () => {
    setLoading(true);
    try {
      await stepUp();
    } finally {
      setLoading(false);
    }
  }, [stepUp]);

  const handleCancel = useCallback(() => {
    setLoading(false);
    dismissStepUp();
  }, [dismissStepUp]);

  return (
    <Modal
      visible={stepUpVisible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={styles.title} numberOfLines={1}>{operationLabel}</Text>

          <Text style={[styles.body, !isDark && { color: colors.text }]}>
            Confirm with {PASSKEY_LABEL} to continue
          </Text>

          {!!stepUpError && !loading && (
            <Text style={styles.error}>{stepUpError}</Text>
          )}

          {loading ? (
            <View style={styles.loadingRow}>
              <KokioLoader size={40} accessibilityLabel="Confirming" />
              <Text style={[styles.loadingText, !isDark && { color: colors.text }]}>Confirming…</Text>
            </View>
          ) : (
            <ButtonRow style={styles.buttonRow}>
              <Button variant="outlined" onPress={handleCancel} accessibilityLabel="Cancel identity confirmation">
                Cancel
              </Button>
              <Button onPress={handleConfirm} accessibilityLabel={`Confirm with ${PASSKEY_LABEL}`}>
                {stepUpError ? "Retry" : "Confirm"}
              </Button>
            </ButtonRow>
          )}
        </View>
      </View>
    </Modal>
  );
}

