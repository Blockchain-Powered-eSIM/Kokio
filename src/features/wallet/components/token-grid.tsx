import React from "react";
import { View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { useColors } from "@/hooks/use-colors";
import { TokenIcon } from "./token-icon";
import { tokenId, type WalletToken } from "../hooks/use-wallet-tokens";
import { NO_VALUE } from "@/lib/format";

// The four built-in tokens; empty slots keep every token in the same place whatever the count.
const TOKEN_SLOTS = 4;

/**
 * Side padding for a row of equal slots with an icon centred in each, so the first icon starts
 * `iconInset` from the row's left edge and the last one ends the same distance from the right.
 */
export function slotRowPadding(rowWidth: number, iconInset: number, iconSize: number, slots: number): number {
  return (slots / (slots - 1)) * (iconInset + iconSize / 2 - rowWidth / (2 * slots));
}

interface TokenGridProps {
  tokens: WalletToken[];
  /** Width of the card the grid fills. */
  width: number;
  /** Distance from the card's left edge to the first token icon. */
  iconInset: number;
  iconSize: number;
}

function TokenCell({ token, iconSize }: { token: WalletToken; iconSize: number }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, alignItems: "center" }}>
      <TokenIcon symbol={token.symbol} icon={token.icon} size={iconSize} />
      <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} bold numberOfLines={1} style={{ marginTop: 8 }}>
        {token.symbol}
      </ThemedText>
      <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} variant="sm" numberOfLines={1} style={{ marginTop: 2 }}>
        {token.amount ?? NO_VALUE}
      </ThemedText>
    </View>
  );
}

export function TokenGrid({ tokens, width, iconInset, iconSize }: TokenGridProps) {
  const shown = tokens.slice(0, TOKEN_SLOTS);
  return (
    <View
      style={{
        marginTop: 20,
        marginBottom: 12,
        paddingHorizontal: slotRowPadding(width, iconInset, iconSize, TOKEN_SLOTS),
        flexDirection: "row",
      }}
    >
      {shown.map((token) => (
        <TokenCell key={tokenId(token)} token={token} iconSize={iconSize} />
      ))}
      {Array.from({ length: TOKEN_SLOTS - shown.length }, (_, i) => <View key={i} style={{ flex: 1 }} />)}
    </View>
  );
}

export default TokenGrid;
