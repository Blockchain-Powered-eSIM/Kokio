import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { TransactionRow } from './transaction-row';
import type { WalletActivityDisplayItem } from '../wallet-activity-display';

/** The most recent wallet activity; tapping the card opens the full Transactions screen. */
export function TransactionsCard({ transactions, inset }: {
  transactions: WalletActivityDisplayItem[];
  inset: number;
}) {
  const colors = useColors();
  const router = useRouter();
  return (
    <Pressable className='flex-1' onPress={() => router.push('/(tabs)/(wallet)/transactions')}>
      <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='flex-1 mx-2 py-3 rounded-3xl mt-5'>
        <View className='flex-row justify-between'>
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='ml-6'>Transactions</ThemedText>
          {transactions.length > 0 &&
            <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='mr-5'>See all</ThemedText>}
        </View>
        {transactions.length > 0 ? (
          <View className='flex-1 gap-y-6 mt-5 mb-3'>
            {transactions.map((item, index) => (
              <TransactionRow key={`${item.id}-${index}`} item={item} color={colors.cardForeground} inset={inset} />
            ))}
          </View>
        ) : (
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='mt-5 ml-6 mb-2'>
            No Transactions to show
          </ThemedText>
        )}
      </ThemedView>
    </Pressable>
  );
}
