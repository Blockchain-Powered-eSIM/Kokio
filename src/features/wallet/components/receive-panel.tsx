import React from "react";
import { View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";

import { ThemedText } from "@/components/themed-text";
import { useColors } from "@/hooks/use-colors";
import { ReceiveAddressCard } from "./receive-address-card";

interface ReceivePanelProps {
  address: string;
  marginTop?: number;
}

export function ReceivePanel({ address, marginTop = 0 }: ReceivePanelProps) {
  const colors = useColors();

  return (
    <View style={{ width: "100%", marginTop }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          marginBottom: 18,
          padding: 12,
          borderRadius: 14,
          borderWidth: 1,
          borderColor: colors.warning,
          backgroundColor: colors.warning + "22",
        }}
      >
        <Ionicons name="warning-outline" size={20} color={colors.warning} />
        <ThemedText lightColor={colors.text} darkColor={colors.foreground} bold style={{ flex: 1 }}>
          Only send Base assets to this address.
        </ThemedText>
      </View>
      <ReceiveAddressCard address={address} />
    </View>
  );
}

export default ReceivePanel;
