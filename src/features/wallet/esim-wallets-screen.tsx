import React from 'react';
import { FlatList, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { selectEsimWallets } from '@/features/esim/esim-display';
import { useEsims } from '@/features/esim/hooks/use-esims';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { EsimWalletRow } from './components/esim-wallet-row';

const EsimWalletsScreen = () => {
  const colors = useColors();
  const { esims } = useEsims();

  return (
    <ThemedView className='flex-1'>
      {/* One card around the rows, like the Transactions screen. */}
      <FlatList
        data={selectEsimWallets(esims)}
        keyExtractor={(doc) => doc.eSimRef}
        contentContainerStyle={{
          marginHorizontal: 8,
          marginTop: 20,
          paddingVertical: 20,
          borderRadius: 24,
          ...cardBorderStyle(colors),
          backgroundColor: colors.card,
        }}
        ItemSeparatorComponent={() => <View style={{ height: 24 }} />}
        renderItem={({ item }) => <EsimWalletRow doc={item} />}
        ListEmptyComponent={
          <ThemedText lightColor={colors.cardForeground} darkColor={colors.cardForeground} className='text-center'>
            No eSIM wallets yet
          </ThemedText>
        }
      />
    </ThemedView>
  );
};

export default EsimWalletsScreen;
