import 'react-native-get-random-values';
import { View, Image, TextInput, ActivityIndicator , Pressable, Keyboard } from 'react-native'
import React, { useState, useEffect } from 'react'
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { KeyboardScreen, useKeyboardVisible } from '@/components/keyboard-screen';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router , useNavigation, useLocalSearchParams } from 'expo-router';
import {
    ContactAvatar, PROFILE_AVATAR_SIZE, PROFILE_AVATAR_SIZE_COMPACT, pickUniqueAvatarColorKey,
} from './components/contact-avatar';
import { useContacts, contactNameError, deleteContactsText, findContactConflict } from './hooks/use-contacts';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { MAX_CONTACT_NAME_LENGTH } from '@/lib/constants/wallet';
import { useColors } from "@/hooks/use-colors";
import { useTheme } from '@/providers/theme-context';
import { useToast } from '@/providers/toast-context';
import { normalizeAddressInput, parseAddressInput } from '@/features/wallet/address';
import { logger } from '@/lib/logger';
import { contactKey } from '@/lib/storage/keys';

const EditContact = () => {
    const colors = useColors();
    const { isDark } = useTheme();
    const inputTextColor = isDark ? 'white' : '#000000';
    const isKeyboardVisible = useKeyboardVisible();
    const { showMessage } = useToast();
    const [alias, setAlias] = useState("");
    const [walletAddress, setWalletAddress] = useState("");

    const [isLoading, setIsLoading] = useState(false);
    const navigation = useNavigation();
    const params = useLocalSearchParams();
    const { contacts, deleteContacts } = useContacts();
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const deleteText = deleteContactsText(1);
    const existingContact = contacts.find((c) => c.id === params.id);

    useEffect(() => {
        // This will capture the wallet address when returning from the QR scan
        const unsubscribe = navigation.addListener('focus', () => {
            if (params.walletAddress) {
                setWalletAddress(params.walletAddress as string);
            }
            if (params.alias) {
                setAlias(params.alias as string);
            }
        });
        return unsubscribe;
    }, [navigation, params]);

    const applyAddressInput = (text: string) => {
        const address = normalizeAddressInput(text);
        if (address === null) {
            showMessage("Only Base addresses can be used", "error");
            return;
        }
        setWalletAddress(address);
    };

    // Every action on this screen closes the keyboard first, so nothing it shows, such as an error, is hidden behind it.
    const handleScan = async () => {
        Keyboard.dismiss();
        router.push({ pathname: "/(tabs)/(wallet)/(contacts)/qr-code", params: { isEdit:"true",id:params.id } });
    };
    
    const handleDelete = async () => {
        setIsDeleting(true);
        const deleted = await deleteContacts([String(params.id)]);
        setIsDeleting(false);
        setIsConfirmingDelete(false);
        showMessage(deleted ? deleteText.done : deleteText.failed, deleted ? 'info' : 'error');
        if (deleted) router.dismissTo('/(tabs)/(wallet)/(contacts)');
    };

    const handleSave = async () => {
        Keyboard.dismiss();
        const nameError = contactNameError(alias);
        if (nameError) {
          showMessage(nameError, "error");
          return;
        }

        const parsed = parseAddressInput(walletAddress);
        if ('error' in parsed) {
          showMessage(parsed.error, "error");
          return;
        }

        const conflict = findContactConflict(contacts, { alias, walletAddress: parsed.address, excludeId: params.id as string });
        if (conflict === 'alias') {
          showMessage("You already have a contact with this alias", "error");
          return;
        }
        if (conflict === 'address') {
          showMessage("You already have a contact with this wallet address", "error");
          return;
        }

        setIsLoading(true);
        try {
          const contactId = params.id;
          // Fetch the existing contact to preserve createdAt
          const existingContactJson = await AsyncStorage.getItem(contactKey(String(contactId)));
          const existingContactRecord = existingContactJson ? JSON.parse(existingContactJson) : null;

          if (!existingContactRecord) {
            throw new Error("Contact not found");
          }

          const editedContactObj = {
            id: contactId,
            alias: alias.trim(),
            walletAddress: parsed.address,
            // Preserve the color a contact was originally assigned - only
            // assign a fresh one if this contact predates avatar colors.
            avatarColorKey: existingContactRecord.avatarColorKey ?? pickUniqueAvatarColorKey(contacts),
            createdAt: existingContactRecord.createdAt, // Preserve original createdAt
            updatedAt: new Date(), // Update with current timestamp
            transactions: existingContactRecord.transactions || [], // Preserve existing transactions
          };

          // Store updated contact
          await AsyncStorage.setItem(contactKey(String(contactId)), JSON.stringify(editedContactObj));

          // No need to update contactIds since this is an update, not a new contact
          // (The contactId should already exist in contactIds)
          // Optional: Show success message
          showMessage("Contact updated successfully", "info");

          // Navigate to contactDetails with updated info
          router.replace({
            pathname: '/(tabs)/(wallet)/(contacts)/contact-details',
            params: {
              alias: editedContactObj.alias,
              avatarColorKey: editedContactObj.avatarColorKey,
              walletAddress: editedContactObj.walletAddress,
              id:params.id
            },
          });
          logger.debug('CONTACT_UPDATED', { editedContactObj });

        // Reset form fields
        } catch (error) {
          logger.error('CONTACT_UPDATE_FAILED', { error });
          showMessage("Failed to update contact", "error");
        } finally {
          setIsLoading(false);
        }
      };
    return (
        <KeyboardScreen>
                {/* Tighter while the keyboard is open, so the fields and buttons fit above it without scrolling. */}
                <ThemedView darkColor='black' className='flex-1'>
                    <View className='w-auto items-center' style={{ marginTop: isKeyboardVisible ? 12 : 32 }}>
                        <ContactAvatar
                            seed={params.id as string}
                            colorKey={existingContact?.avatarColorKey}
                            alias={alias || '?'}
                            size={isKeyboardVisible ? PROFILE_AVATAR_SIZE_COMPACT : PROFILE_AVATAR_SIZE}
                        />
                    </View>
                    <View className='flex-1 gap-y-3' style={{ marginTop: isKeyboardVisible ? 16 : 65 }}>
                        <ThemedView lightColor="#FFFFFF" darkColor={colors.itemBackground} className='w-auto mx-2  py-3 rounded-3xl '>
                            <ThemedText lightColor="#000000" darkColor={colors.foreground} className=' ml-6'>Alias</ThemedText>
                            <TextInput
                                value={alias}
                                placeholder='Enter a name for this contact'
                                className='text-[15px] font-LexendLight mb-2 ml-6 mt-2 '
                                style={{ color: inputTextColor }}
                                placeholderTextColor={colors.mutedForeground}
                                maxLength={MAX_CONTACT_NAME_LENGTH}
                                onChangeText={(text) => setAlias(text)}
                            />
                        </ThemedView>
                        <ThemedView lightColor="#FFFFFF" darkColor={colors.itemBackground} className='w-auto mx-2  py-3 rounded-3xl '>
                            <ThemedText lightColor="#000000" darkColor={colors.foreground} className=' ml-6'>Wallet Address</ThemedText>
                            <TextInput
                                value={walletAddress}
                                placeholder='Enter wallet address or scan QR code'
                                className='text-[15px] w-[80%] font-LexendLight mb-2 ml-6 mt-2 '
                                style={{ color: inputTextColor }}
                                placeholderTextColor={colors.mutedForeground}
                                onChangeText={applyAddressInput}
                                multiline={true}
                                numberOfLines={2}
                                textAlignVertical="top"
                            />
                            < Pressable onPress={handleScan} className='absolute right-5 bottom-5'>
                                <Ionicons name="scan-outline" size={24} color={inputTextColor} />

                            </Pressable>
                        </ThemedView>
                        <Pressable
                            onPress={() => { Keyboard.dismiss(); setIsConfirmingDelete(true); }}
                            disabled={isLoading}
                            accessibilityRole="button"
                            accessibilityLabel="Delete contact"
                        >
                            <ThemedView lightColor="#FFFFFF" darkColor={colors.itemBackground} className='w-auto mx-2 flex-row  py-5 rounded-3xl '>
                                <Image source={require('@/assets/images/wallet/trashIcon.png')} className='h-[24] w-[24] ml-6'/>
                                <ThemedText lightColor="#000000" className='ml-4'  darkColor={colors.pink}>Delete Contact</ThemedText>
                            </ThemedView>
                        </Pressable>
                        <ConfirmModal
                            visible={isConfirmingDelete}
                            title={deleteText.title}
                            body={deleteText.body}
                            primaryLabel="Delete"
                            secondaryLabel="Cancel"
                            primaryColor={colors.destructive}
                            loading={isDeleting}
                            onPrimary={handleDelete}
                            onSecondary={() => setIsConfirmingDelete(false)}
                        />

                        <View style={{ flexDirection: "row", gap: 12, marginTop: isKeyboardVisible ? 16 : 30, marginBottom: 20 }}>
                            <Pressable
                                onPress={() => router.back()}
                                style={{
                                    flex: 1,
                                    minHeight: 50,
                                    borderRadius: 999,
                                    borderWidth: 1.5,
                                    borderColor: colors.ctaBackground,
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Cancel"
                            >
                                <ThemedText lightColor="#000000" style={{ fontSize: 16, fontWeight: "700" }}>Cancel</ThemedText>
                            </Pressable>
                            <Pressable
                                onPress={handleSave}
                                disabled={isLoading}
                                style={{
                                    flex: 1,
                                    minHeight: 50,
                                    borderRadius: 999,
                                    flexDirection: "row",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    backgroundColor: colors.ctaBackground,
                                    opacity: isLoading ? 0.5 : 1,
                                }}
                                accessibilityRole="button"
                                accessibilityLabel="Save contact"
                            >
                                {isLoading ? (
                                    <ActivityIndicator color={colors.ctaForeground} />
                                ) : (
                                    <ThemedText style={{ fontSize: 16, fontWeight: "700", color: colors.ctaForeground }}>
                                        Save
                                    </ThemedText>
                                )}
                            </Pressable>
                        </View>
                    </View>

                </ThemedView>
        </KeyboardScreen>
    )
}

export default EditContact;
