import React from "react";
import { Modal, StyleSheet, Text, View } from "react-native";

import { useThemeColor } from "@/hooks/use-theme-color";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { Button, ButtonRow } from "./button";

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
  const textColor = useThemeColor({}, "text");
  const foregroundColor = useThemeColor({}, "foreground");

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : (onRequestClose ?? onSecondary)}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          <View style={[styles.contentContainer, { backgroundColor: colors.popover }]}>
            <Text style={[styles.title, { color: textColor }]}>{title}</Text>
            <Text style={[styles.body, { color: foregroundColor }]}>{body}</Text>
            {children}
            <ButtonRow style={styles.buttonRow}>
              <Button variant="outlined" onPress={onSecondary} disabled={loading}>{secondaryLabel}</Button>
              <Button variant={primaryVariant} onPress={onPrimary} loading={loading}>{primaryLabel}</Button>
            </ButtonRow>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default ConfirmModal;
