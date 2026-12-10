import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { useTheme } from '@/providers/theme-context';
import { TransactionRow } from '@/features/wallet/components/transaction-row';
import type { WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';
import { TRANSACTION_FROM_CONTACT } from '@/lib/constants/routes';

export const ContactTransactionCard = ({
  title,
  emptyText,
  transactions,
}: {
  title: string;
  emptyText: string;
  transactions: WalletActivityDisplayItem[];
}) => {
  const router = useRouter();
  const colors = useColors();
  const { isDark } = useTheme();

  return (
    <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='mx-2 py-3 rounded-3xl mt-5'>
      <ThemedText lightColor={colors.text} darkColor={colors.foreground} className='ml-6'>{title}</ThemedText>
      {transactions.length > 0 ? (
        <View className='gap-y-6 mt-5 mb-3'>
          {transactions.map((item, index) => (
            <TransactionRow
              key={`${item.id}-${index}`}
              item={item}
              color={colors.text}
              detailColor={isDark ? colors.foreground : colors.text}
              sentColor={isDark ? colors.primary : colors.text}
              onPress={() => router.push({
                pathname: '/(tabs)/(wallet)/transaction-details',
                params: { transaction: JSON.stringify(item), from: TRANSACTION_FROM_CONTACT },
              })}
            />
          ))}
        </View>
      ) : (
        <ThemedText lightColor={colors.text} darkColor={colors.foreground} className='mt-5 ml-6 mb-2'>
          {emptyText}
        </ThemedText>
      )}
    </ThemedView>
  );
};
