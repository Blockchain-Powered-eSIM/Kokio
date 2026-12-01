import React from 'react';
import { FlatList, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { selectEsimWallets } from '@/features/esim/esim-display';
import { useEsims } from '@/features/esim/hooks/use-esims';
import { useColors } from '@/hooks/use-colors';
import { EsimWalletRow } from './components/esim-wallet-row';

const EsimWalletsScreen = () => {
  const colors = useColors();
  const { esims } = useEsims();

  return (
    <ThemedView className='flex-1'>
      <FlatList
        data={selectEsimWallets(esims)}
        keyExtractor={(doc) => doc.eSimRef}
        contentContainerStyle={{ padding: 8, paddingBottom: 100 }}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => <EsimWalletRow doc={item} />}
        ListEmptyComponent={
          <ThemedText lightColor="#000000" darkColor={colors.foreground} className='text-center mt-10'>
            No eSIM wallets yet
          </ThemedText>
        }
      />
    </ThemedView>
  );
};

export default EsimWalletsScreen;
