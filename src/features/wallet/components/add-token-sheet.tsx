import React, { forwardRef, useState } from "react";
import { Keyboard, Pressable, View } from "react-native";
import BottomSheet, { BottomSheetView, BottomSheetBackdrop, BottomSheetTextInput } from "@gorhom/bottom-sheet";
import Ionicons from "@expo/vector-icons/Ionicons";
import { isAddress } from "viem";

import { ThemedText } from "@/components/themed-text";
import { useColors } from "@/hooks/use-colors";
import { Button } from "@/components/ui/button";
import { useToast } from "@/providers/toast-context";
import { CustomTokenError, type CustomToken } from "../hooks/use-custom-tokens";
import { logger } from "@/lib/logger";

interface AddTokenSheetProps {
  onAdd: (address: string) => Promise<CustomToken>;
  onAdded?: (token: CustomToken) => void;
}

export const AddTokenSheet = forwardRef<BottomSheet, AddTokenSheetProps>(({ onAdd, onAdded }, ref) => {
  const colors = useColors();
  const { showMessage } = useToast();
  const [contractAddress, setContractAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const trimmed = contractAddress.trim();
  const showInvalid = trimmed.length > 0 && !isAddress(trimmed);
  const canSubmit = isAddress(trimmed) && !isSubmitting;

  const handleAdd = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    try {
      const token = await onAdd(trimmed);
      showMessage(`Added ${token.symbol}`, "info");
      setContractAddress("");
      onAdded?.(token);
    } catch (error) {
      const message = error instanceof CustomTokenError ? error.message : "Failed to add token";
      if (!(error instanceof CustomTokenError)) {
        logger.error("ADD_TOKEN_FAILED", { error });
      }
      showMessage(message, "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      enableDynamicSizing
      enablePanDownToClose
      // The sheet rides up with the keyboard so the address box and Add button stay visible.
      // No adjustResize on Android: edge-to-edge stops the window resizing, so the sheet must lift itself.
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      // When closing starts, not when it ends, so the keyboard leaves with the sheet rather than after it.
      onAnimate={(_from, to) => {
        if (to === -1) Keyboard.dismiss();
      }}
      backgroundStyle={{ backgroundColor: colors.sheetBackground }}
      backdropComponent={(props) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      )}
    >
      <BottomSheetView>
        {/* A tap anywhere in the sheet, outside the address box, closes the keyboard. */}
        <Pressable onPress={Keyboard.dismiss} accessible={false} style={{ padding: 20 }}>
        <ThemedText lightColor={colors.text} darkColor={colors.foreground} bold variant="xl">Add a token</ThemedText>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginTop: 14,
            padding: 12,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: colors.warning,
            backgroundColor: colors.warning + "22",
          }}
        >
          <Ionicons name="warning-outline" size={20} color={colors.warning} />
          <ThemedText lightColor={colors.text} darkColor={colors.foreground} style={{ flex: 1 }}>
            Only add verified tokens. Scam tokens can look identical to real ones.
          </ThemedText>
        </View>

        <ThemedText lightColor={colors.text} darkColor={colors.mutedForeground} variant="sm" style={{ marginTop: 20, marginBottom: 6 }}>
          Network
        </ThemedText>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingHorizontal: 14,
            minHeight: 50,
            borderRadius: 14,
            backgroundColor: colors.inputBackground,
          }}
        >
          <ThemedText lightColor={colors.text} darkColor={colors.foreground}>Base</ThemedText>
          <Ionicons name="lock-closed-outline" size={16} color={colors.mutedForeground} />
        </View>

        <ThemedText lightColor={colors.text} darkColor={colors.mutedForeground} variant="sm" style={{ marginTop: 16, marginBottom: 6 }}>
          Token contract address
        </ThemedText>
        <BottomSheetTextInput
          value={contractAddress}
          onChangeText={setContractAddress}
          placeholder="0x..."
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            minHeight: 50,
            paddingHorizontal: 14,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: showInvalid ? colors.destructive : colors.mutedForeground,
            color: colors.foreground,
            backgroundColor: colors.inputBackground,
          }}
        />
        {showInvalid && (
          <ThemedText style={{ color: colors.destructive, marginTop: 6, fontSize: 12.5 }}>
            This is not a valid contract address.
          </ThemedText>
        )}
        <View style={{ marginTop: 24 }}>
          <Button size="medium" disabled={!isAddress(trimmed)} loading={isSubmitting} onPress={handleAdd}>
            Add token
          </Button>
        </View>
        </Pressable>
      </BottomSheetView>
    </BottomSheet>
  );
});

AddTokenSheet.displayName = "AddTokenSheet";

export default AddTokenSheet;
