import React from 'react';
import { FlatList } from 'react-native';
import { router, Stack } from 'expo-router';
import { HeaderIconButton } from '@/components/navigation/stack-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useColors } from '@/hooks/use-colors';
import { ContactRow } from './components/contact-row';
import { useContacts, type Contact } from './hooks/use-contacts';

function openContact({ id, alias, avatarColorKey, walletAddress }: Contact) {
  router.push({
    pathname: '/(tabs)/(wallet)/(contacts)/contact-details',
    params: { id, alias, avatarColorKey, walletAddress },
  });
}

function openHistory({ id }: Contact) {
  router.push({ pathname: '/(tabs)/(wallet)/(contacts)/contact-transactions', params: { id } });
}

const ContactsScreen = () => {
  const colors = useColors();
  const { contacts } = useContacts();

  return (
    <ThemedView className='flex-1'>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderIconButton
              icon="add"
              accessibilityLabel="Add contact"
              onPress={() => router.push('/(tabs)/(wallet)/(contacts)/add-contact')}
            />
          ),
        }}
      />
      <FlatList
        data={contacts}
        keyExtractor={(contact) => contact.id}
        contentContainerStyle={{ padding: 8, paddingBottom: 100 }}
        renderItem={({ item, index }) => (
          <ThemedView
            lightColor="#FFFFFF"
            darkColor={colors.itemBackground}
            style={{
              borderTopLeftRadius: index === 0 ? 21 : 0,
              borderTopRightRadius: index === 0 ? 21 : 0,
              borderBottomLeftRadius: index === contacts.length - 1 ? 21 : 0,
              borderBottomRightRadius: index === contacts.length - 1 ? 21 : 0,
            }}
          >
            <ContactRow
              contact={item}
              onPress={() => openContact(item)}
              onOpenHistory={() => openHistory(item)}
            />
          </ThemedView>
        )}
        ListEmptyComponent={
          <ThemedText lightColor="#000000" darkColor={colors.foreground} className='text-center mt-10'>
            No contacts yet
          </ThemedText>
        }
      />
    </ThemedView>
  );
};

export default ContactsScreen;
