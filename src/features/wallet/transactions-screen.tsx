import { View, ScrollView } from 'react-native';
import React from 'react';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useRouter } from 'expo-router';
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from '@/components/ui/card';
import { useTheme } from '@/providers/theme-context';
import { useContacts } from '@/features/contacts/hooks/use-contacts';
import { TransactionRow } from './components/transaction-row';
import { useWalletActivityFeed } from './hooks/use-wallet-activity-feed';

const Transactions = () => {
  const router = useRouter();
  const colors = useColors();
  const { isDark } = useTheme();
  const { contacts } = useContacts();
  const { entries } = useWalletActivityFeed(contacts);
  const transactions = entries.filter((tx) => tx.status === 'completed');

  return (
    <ThemedView lightColor={colors.background} darkColor={colors.background} className='flex-1'>
      <ScrollView className='flex-1' contentContainerStyle={{ paddingBottom: 140 }}>
        <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='mx-2 py-3 rounded-3xl mt-5'>
          <ThemedText darkColor={colors.foreground} className='ml-6'>Completed</ThemedText>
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
                    pathname: "/(tabs)/(wallet)/transaction-details",
                    params: { transaction: JSON.stringify(item) },
                  })}
                />
              ))}
            </View>
          ) : (
            <ThemedText darkColor={colors.foreground} className='mt-5 ml-6 mb-2'>
              No Transactions to show
            </ThemedText>
          )}

        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
};

export default Transactions;
