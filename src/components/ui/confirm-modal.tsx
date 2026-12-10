import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";

import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { Button, ButtonRow } from "./button";
import { MAX_POPUP_WIDTH } from "@/lib/constants/layout";

interface ConfirmModalProps {
  visible: boolean;
  title: string;
  body: string;
  primaryLabel: string;
  secondaryLabel: string;
  onPrimary: () => void;
  onSecondary: () => void;
  onRequestClose?: () => void;
  /** `danger` for an action that deletes or cancels something. Defaults to the normal filled button. */
  primaryVariant?: "filled" | "danger";
  loading?: boolean;
  children?: React.ReactNode;
}

const createStyles = (colors: Palette) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  modalContainer: {
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    flex: 1,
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
  body: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    paddingHorizontal: 32,
  },
  buttonRow: {
    marginTop: 28,
    padding: 16,
  },
});

export function ConfirmModal({
  visible, title, body, primaryLabel, secondaryLabel,
  onPrimary, onSecondary, onRequestClose, primaryVariant = "filled", loading, children,
}: ConfirmModalProps) {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const textColor = colors.text;
  const foregroundColor = colors.foreground;
  // Back button, back gesture and a tap outside the popup all do the same as Cancel.
  const close = loading ? undefined : (onRequestClose ?? onSecondary);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={close}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable style={styles.overlay} onPress={close} accessibilityLabel="Close" accessibilityRole="button">
        <View style={styles.modalContainer}>
          {/* Takes taps inside the popup, so only taps on the dimmed area close it. */}
          <View
            style={[styles.contentContainer, { backgroundColor: colors.popover }]}
            onStartShouldSetResponder={() => true}
          >
            <Text style={[styles.title, { color: textColor }]}>{title}</Text>
            <Text style={[styles.body, { color: foregroundColor }]}>{body}</Text>
            {children}
            <ButtonRow style={styles.buttonRow}>
              <Button variant="outlined" onPress={onSecondary} disabled={loading}>{secondaryLabel}</Button>
              <Button variant={primaryVariant} onPress={onPrimary} loading={loading}>{primaryLabel}</Button>
            </ButtonRow>
          </View>
        </View>
      </Pressable>
    </Modal>
  );
}

export default ConfirmModal;
