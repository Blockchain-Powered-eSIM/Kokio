import { View, ScrollView } from 'react-native'
import React, { useRef } from 'react'
import { Stack } from 'expo-router';
import BottomSheet from '@gorhom/bottom-sheet';
import { HeaderIconButton } from '@/components/navigation/stack-header';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from '@/components/ui/card';
import { sortTokensByBalance, tokenId, useWalletTokens } from './hooks/use-wallet-tokens';
import { useCustomTokens } from './hooks/use-custom-tokens';
import { useKokio } from '@/hooks/use-kokio';
import { AddTokenSheet } from './components/add-token-sheet';
import { TokenIcon } from './components/token-icon';
import { NO_VALUE } from '@/lib/format';

const Tokens = () => {
  const colors = useColors();
  const { kokio } = useKokio();
  const { tokens: customTokens, addToken } = useCustomTokens();
  const { tokens } = useWalletTokens(kokio.deviceWalletAddress, customTokens);
  const addTokenSheetRef = useRef<BottomSheet>(null);
  return (
    <ThemedView lightColor={colors.background} darkColor={colors.background} className='flex-1'>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderIconButton
              icon="add"
              accessibilityLabel="Add token"
              onPress={() => addTokenSheetRef.current?.snapToIndex(0)}
            />
          ),
        }}
      />
      <ScrollView className='flex-1' contentContainerStyle={{ paddingBottom: 100 }}>
        <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='mx-2 py-3 rounded-3xl mt-5 w-auto'>
          <View className="px-4">
            <View className='flex-row justify-between'>
              <ThemedText darkColor={colors.foreground} className='ml-2'>Tokens</ThemedText>
              <ThemedText darkColor={colors.foreground} className='mr-2'>Amount</ThemedText>
            </View>

            <View className='gap-y-3 mt-5 mb-3'>
              {sortTokensByBalance(tokens).map((token) => (
                <View key={tokenId(token)} className='flex-row items-center justify-between mx-3'>
                  <View className='flex-row items-center flex-1'>
                    <TokenIcon symbol={token.symbol} icon={token.icon} size={48} />
                    <ThemedText bold variant='xl' numberOfLines={1} className='ml-3 mr-3' style={{ flexShrink: 1 }}>{token.symbol}</ThemedText>
                  </View>
                  <View className='flex-col items-end'>
                    <ThemedText variant='xl'>{token.amount ?? NO_VALUE}</ThemedText>
                    <ThemedText darkColor={colors.foreground} variant='sm'>{token.usd ? `$${token.usd}` : ''}</ThemedText>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </ThemedView>
      </ScrollView>
      <AddTokenSheet ref={addTokenSheetRef} onAdd={(address) => addToken(address, tokens.flatMap((t) => (t.address ? [t.address] : [])))}onAdded={() => addTokenSheetRef.current?.close()} />
    </ThemedView>
  )
}

export default Tokens;
