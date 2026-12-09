import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router, Stack } from 'expo-router';
import { HeaderBackControl, HeaderIconButton } from '@/components/navigation/stack-header';
import { ServiceStatusBadge } from '@/components/service-status/service-status-badge';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { useColors } from '@/hooks/use-colors';
import { cardBorderStyle } from '@/components/ui/card';
import { useToast } from '@/providers/toast-context';
import { ContactRow } from './components/contact-row';
import { useContactSelection } from './hooks/use-contact-selection';
import { deleteContactsText, useContacts, type Contact } from './hooks/use-contacts';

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
  const { contacts, deleteContacts } = useContacts();
  const { selectedIds, isSelecting, toggle, clear } = useContactSelection();
  const { showMessage } = useToast();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  // Kept after the selection is cleared, so the question doesn't change while its dialog fades out.
  const [confirmedCount, setConfirmedCount] = useState(0);
  const text = deleteContactsText(confirmedCount);

  const confirmDelete = () => {
    setConfirmedCount(selectedIds.length);
    setIsConfirming(true);
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    const deleted = await deleteContacts(selectedIds);
    setIsDeleting(false);
    setIsConfirming(false);
    clear();
    showMessage(deleted ? text.done : text.failed, deleted ? 'info' : 'error');
  };

  return (
    <ThemedView className='flex-1'>
      <Stack.Screen
        options={{
          title: isSelecting ? `${selectedIds.length} selected` : 'Contacts',
          gestureEnabled: !isSelecting,
          headerLeft: () => isSelecting
            ? <HeaderIconButton icon="close" accessibilityLabel="Stop selecting" onPress={clear} />
            : <HeaderBackControl />,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {isSelecting ? (
                <HeaderIconButton
                  icon="trash-outline"
                  accessibilityLabel="Delete selected contacts"
                  onPress={confirmDelete}
                />
              ) : (
                <HeaderIconButton
                  icon="add"
                  accessibilityLabel="Add contact"
                  onPress={() => router.push('/(tabs)/(wallet)/(contacts)/add-contact')}
                />
              )}
              <ServiceStatusBadge />
            </View>
          ),
        }}
      />
      <FlatList
        data={contacts}
        extraData={selectedIds}
        keyExtractor={(contact) => contact.id}
        contentContainerStyle={{ padding: 8, paddingBottom: 100 }}
        renderItem={({ item, index }) => (
          <ThemedView
            lightColor={colors.card}
            darkColor={colors.card}
            // Rows join into one card, so only its outer edge gets the border.
            style={{
              ...cardBorderStyle(colors),
              borderTopWidth: index === 0 ? StyleSheet.hairlineWidth : 0,
              borderBottomWidth: index === contacts.length - 1 ? StyleSheet.hairlineWidth : 0,
              borderTopLeftRadius: index === 0 ? 21 : 0,
              borderTopRightRadius: index === 0 ? 21 : 0,
              borderBottomLeftRadius: index === contacts.length - 1 ? 21 : 0,
              borderBottomRightRadius: index === contacts.length - 1 ? 21 : 0,
            }}
          >
            <ContactRow
              contact={item}
              isSelecting={isSelecting}
              isSelected={selectedIds.includes(item.id)}
              onPress={() => (isSelecting ? toggle(item.id) : openContact(item))}
              onLongPress={() => toggle(item.id)}
              onOpenHistory={() => openHistory(item)}
            />
          </ThemedView>
        )}
        ListEmptyComponent={
          <ThemedText lightColor={colors.text} darkColor={colors.foreground} className='text-center mt-10'>
            No contacts yet
          </ThemedText>
        }
      />
      <ConfirmModal
        visible={isConfirming}
        title={text.title}
        body={text.body}
        primaryLabel="Delete"
        secondaryLabel="Cancel"
        primaryVariant="danger"
        loading={isDeleting}
        onPrimary={handleDelete}
        onSecondary={() => setIsConfirming(false)}
      />
    </ThemedView>
  );
};

export default ContactsScreen;
