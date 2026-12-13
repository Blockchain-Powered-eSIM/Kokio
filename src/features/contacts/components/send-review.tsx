import React from 'react';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';

export const SendReview = ({
  recipientLabel,
  amountLabel,
  networkFeeLabel,
  showSeparateFeeNote,
  totalLabel,
  insufficientForGas,
}: {
  recipientLabel: string;
  amountLabel: string;
  networkFeeLabel: string;
  showSeparateFeeNote: boolean;
  totalLabel: string;
  insufficientForGas: boolean;
}) => {
  const colors = useColors();

  return (
    <>
      <ThemedText bold className='mb-2 ml-1' style={{ color: colors.pageMutedForeground }}>Review</ThemedText>
      <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='w-full mb-3 px-5 py-4 rounded-3xl'>
        <View className='flex-row justify-between'>
          <ThemedText lightColor={colors.text}>To:</ThemedText>
          <ThemedText lightColor={colors.text} bold numberOfLines={1} className='ml-3' style={{ flexShrink: 1 }}>{recipientLabel}</ThemedText>
        </View>
        <View className='flex-row mt-2 justify-between'>
          <ThemedText lightColor={colors.text}>Amount:</ThemedText>
          <ThemedText lightColor={colors.text}>{amountLabel}</ThemedText>
        </View>
        <View className='flex-row mt-2 justify-between'>
          <ThemedText lightColor={colors.text}>Network fee:</ThemedText>
          <ThemedText lightColor={colors.text}>{networkFeeLabel}</ThemedText>
        </View>
        {showSeparateFeeNote && (
          <ThemedText style={{ color: colors.mutedForeground, fontSize: 12, marginTop: 2 }}>
            Paid from the ETH balance, separately from this transfer.
          </ThemedText>
        )}
        <View className='flex-row mt-2 justify-between'>
          <ThemedText lightColor={colors.text}>Total:</ThemedText>
          <ThemedText lightColor={colors.text}>{totalLabel}</ThemedText>
        </View>
        {insufficientForGas && (
          <ThemedText style={{ color: colors.destructive, fontSize: 12.5, marginTop: 6 }}>
            Not enough ETH to cover the network fee.
          </ThemedText>
        )}
      </ThemedView>
    </>
  );
};
