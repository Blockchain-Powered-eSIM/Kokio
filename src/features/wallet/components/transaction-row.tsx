import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { WALLET_ICON_SIZE } from '@/lib/constants/wallet';
import { shortenAddress } from '../address';
import type { WalletActivityDisplayItem } from '../wallet-activity-display';
import { capitalizeFirst, NO_VALUE } from '@/lib/format';

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: 17.5,
    gap: 12,
  },
  // Shrinks before the amount does, so a long name is cut instead of pushing it off the screen.
  party: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    height: WALLET_ICON_SIZE,
    width: WALLET_ICON_SIZE,
  },
  partyText: {
    flex: 1,
    alignItems: 'flex-start',
    marginLeft: 10.5,
  },
  amount: {
    maxWidth: '50%',
    alignItems: 'flex-end',
  },
});

/** One transfer or wallet event, in every list that shows them. */
export const TransactionRow = ({
  item,
  color,
  detailColor = color,
  sentColor = detailColor,
  onPress,
  inset,
}: {
  item: WalletActivityDisplayItem;
  /** Side margin of the row; defaults to the list spacing. */
  inset?: number;
  color: string;
  /** For the smaller line under the name and the amount. */
  detailColor?: string;
  /** For the smaller line under the name when it was sent. */
  sentColor?: string;
  onPress?: () => void;
}) => {
  const content = (
    <>
      <View style={styles.party}>
        {/* contain: the unfinished-transfer icon is not square and would be cropped. */}
        <Image source={item.icon} style={styles.icon} resizeMode="contain" />
        <View style={styles.partyText}>
          <ThemedText variant="xl" numberOfLines={1} ellipsizeMode={item.name ? 'tail' : 'middle'} style={{ color }}>
            {item.name ?? shortenAddress(item.walletId)}
          </ThemedText>
          <ThemedText variant="sm" numberOfLines={1} style={{ color: item.type === 'received' || item.type === 'setup' ? detailColor : sentColor }}>
            {item.statusLabel}
          </ThemedText>
        </View>
      </View>
      <View style={styles.amount}>
        <ThemedText variant="xl" numberOfLines={1} style={{ color }}>{item.amount || NO_VALUE}</ThemedText>
        <ThemedText variant="sm" style={{ color: detailColor }}>{capitalizeFirst(item.status)}</ThemedText>
      </View>
    </>
  );

  const rowStyle = inset === undefined ? styles.row : [styles.row, { marginHorizontal: inset }];
  // Without its own action the row stays a plain view, so a tappable card around it gets the tap.
  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={rowStyle}>
      {content}
    </Pressable>
  );
};
