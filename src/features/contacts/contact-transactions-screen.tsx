import React from 'react';
import { ScrollView } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ThemedView } from '@/components/themed-view';
import { useContactHistory } from './hooks/use-contact-history';
import { ContactTransactionCard } from './components/contact-transaction-card';

const ContactTransactions = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transactions = useContactHistory(id);

  return (
    <ThemedView className='flex-1'>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <ContactTransactionCard
          title="Pending"
          emptyText="No Pending Transactions"
          transactions={transactions.filter((tx) => tx.status === 'pending')}
        />
        <ContactTransactionCard
          title="Completed"
          emptyText="No Transactions to show"
          transactions={transactions.filter((tx) => tx.status === 'completed')}
        />
      </ScrollView>
    </ThemedView>
  );
};

export default ContactTransactions;
