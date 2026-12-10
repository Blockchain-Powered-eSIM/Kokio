import { View, Image, Pressable, ScrollView } from 'react-native'
import React from 'react'
import { router, useLocalSearchParams } from 'expo-router'
import Ionicons from '@expo/vector-icons/Ionicons';
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { CopyRow, LinkRow } from '@/components/ui/detail-rows';
import { TransactionRow } from '@/features/wallet/components/transaction-row';
import { checksumAddress } from '@/features/wallet/address';
import { openAddressInExplorer } from '@/features/wallet/explorer-links';
import { ContactAvatar } from './components/contact-avatar';
import { useContactHistory } from './hooks/use-contact-history';
import { useColors } from "@/hooks/use-colors";
import { cardBorderStyle } from "@/components/ui/card";
import { useTheme } from '@/providers/theme-context';

const ContactDetails = () => {
  const colors = useColors();
  const { isDark } = useTheme();
  const iconTintColor = colors.text;
  const { id, alias, avatarColorKey, walletAddress } = useLocalSearchParams<{
    id: string; alias: string; avatarColorKey?: string; walletAddress?: string;
  }>();
  const address = walletAddress ? checksumAddress(walletAddress) : undefined;
  const transactions = useContactHistory(id);
  const hasTransactions = transactions.length > 0;

  return (
    <ThemedView darkColor={colors.background} className='flex-1  '>
      <ScrollView className='flex-1 pb-5'>
      <View className='w-auto mt-4   items-center '>
        <ContactAvatar seed={id} colorKey={avatarColorKey} alias={alias} size={120} />
        <ThemedText lightColor={colors.text} variant='xxl' numberOfLines={2} className='text-center mt-4 mx-5'>{alias}</ThemedText>

      </View>
      <View className='w-full h-auto  mt-10 gap-x-2 flex-row  mx-2 '>
        <Pressable onPress={() => router.push({ pathname: '/(tabs)/(wallet)/(contacts)/send-to-contact', params: { alias: alias, avatarColorKey: avatarColorKey, id: id } })} className='flex-1  items-center'>
          <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='w-[70%] ml-[-30] rounded-3xl py-5  justify-center items-center'>

            <Image source={require("@/assets/images/wallet/sendImg.png")} className='h-[32] w-[32]' />
            <ThemedText lightColor={colors.text} variant='sm' className='text-white mt-2' bold>Send</ThemedText>
          </ThemedView>
        </Pressable>
        <Pressable onPress={() => router.replace({ pathname: "/(tabs)/(wallet)/(contacts)/edit-contact", params: { alias: alias, id: id, walletAddress: walletAddress } })} className='flex-1'>
          <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='w-[70%] ml-7  rounded-3xl py-5  justify-center items-center'>
            <Ionicons name="create-outline" size={28} color={iconTintColor} />
            <ThemedText lightColor={colors.text} variant='sm' className='text-white mt-2' bold>Edit</ThemedText>
          </ThemedView>
        </Pressable>
      </View>
      {address ? (
        <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className='mx-2 rounded-3xl mt-[20]'>
          <CopyRow label="Address" value={address} />
          <LinkRow label="Block explorer" onPress={() => openAddressInExplorer(address)} />
        </ThemedView>
      ) : null}
      <Pressable
        disabled={!hasTransactions}
        onPress={() => router.push({ pathname: "/(tabs)/(wallet)/(contacts)/contact-transactions", params: { id } })}
      >
        <ThemedView lightColor={colors.card} darkColor={colors.card} style={cardBorderStyle(colors)} className=' h-auto mx-2  py-3 rounded-3xl mt-[20] '>
          <View className='flex-row justify-between'>
            <ThemedText lightColor={colors.text} darkColor={colors.foreground} className=' ml-6'>Transactions</ThemedText>
            {hasTransactions &&
              <ThemedText lightColor={colors.text} darkColor={colors.foreground} className=' mr-5'>See all</ThemedText>}
          </View>
          {hasTransactions ?
            <View className='w-full gap-y-6 mt-5 mb-3'>
              {transactions.map((item, index) => (
                <TransactionRow
                  key={`${item.id}-${index}`}
                  item={item}
                  color={colors.text}
                  detailColor={isDark ? colors.foreground : colors.text}
                  sentColor={isDark ? colors.primary : colors.text}
                />
              ))}
            </View> :
            <ThemedText lightColor={colors.text} darkColor={colors.foreground} className=' mt-5 ml-6 mb-2' >No Transactions to show</ThemedText>}

        </ThemedView>
      </Pressable>
      </ScrollView>
    </ThemedView>
  )
}

export default ContactDetails;
