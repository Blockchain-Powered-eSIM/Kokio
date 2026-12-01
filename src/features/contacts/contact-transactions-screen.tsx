import React from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useColors } from '@/hooks/use-colors';
import { useTheme } from '@/providers/theme-context';
import { TransactionRow } from '@/features/wallet/components/transaction-row';
import type { WalletActivityDisplayItem } from '@/features/wallet/wallet-activity-display';
import { TRANSACTION_FROM_CONTACT } from '@/lib/constants/routes';
import { useContactHistory } from './hooks/use-contact-history';

const TransactionCard = ({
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
    <ThemedView lightColor="#FFFFFF" darkColor={colors.itemBackground} className='mx-2 py-3 rounded-3xl mt-5'>
      <ThemedText lightColor="#000000" darkColor={colors.foreground} className='ml-6'>{title}</ThemedText>
      {transactions.length > 0 ? (
        <View className='gap-y-6 mt-5 mb-3'>
          {transactions.map((item, index) => (
            <TransactionRow
              key={`${item.id}-${index}`}
              item={item}
              color={isDark ? colors.text : '#000000'}
              detailColor={isDark ? colors.foreground : '#000000'}
              sentColor={isDark ? colors.primary : '#000000'}
              onPress={() => router.push({
                pathname: '/(tabs)/(wallet)/transaction-details',
                params: { transaction: JSON.stringify(item), from: TRANSACTION_FROM_CONTACT },
              })}
            />
          ))}
        </View>
      ) : (
        <ThemedText lightColor="#000000" darkColor={colors.foreground} className='mt-5 ml-6 mb-2'>
          {emptyText}
        </ThemedText>
      )}
    </ThemedView>
  );
};

const ContactTransactions = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transactions = useContactHistory(id);

  return (
    <ThemedView className='flex-1'>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <TransactionCard
          title="Pending"
          emptyText="No Pending Transactions"
          transactions={transactions.filter((tx) => tx.status === 'pending')}
        />
        <TransactionCard
          title="Completed"
          emptyText="No Transactions to show"
          transactions={transactions.filter((tx) => tx.status === 'completed')}
        />
      </ScrollView>
    </ThemedView>
  );
};

export default ContactTransactions;
