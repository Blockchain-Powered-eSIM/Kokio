import 'react-native-get-random-values';
import { View, TextInput, ActivityIndicator , Pressable, Keyboard } from 'react-native'
import React, { useState, useEffect, useMemo } from 'react'
import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { KeyboardScreen, useKeyboardVisible } from '@/components/keyboard-screen';
import Ionicons from '@expo/vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { v4 as uuidv4 } from 'uuid';
import { router , useNavigation, useLocalSearchParams } from 'expo-router';
import {
    ContactAvatar, PROFILE_AVATAR_SIZE, PROFILE_AVATAR_SIZE_COMPACT, pickUniqueAvatarColorKey,
} from './components/contact-avatar';
import { useContacts, contactNameError, findContactConflict } from './hooks/use-contacts';
import { MAX_CONTACT_NAME_LENGTH } from '@/lib/constants/wallet';
import { useColors } from "@/hooks/use-colors";
import { useTheme } from '@/providers/theme-context';
import { useToast } from '@/providers/toast-context';
import { pasteAddressFromClipboard } from './clipboard-address';
import { normalizeAddressInput, parseAddressInput } from '@/features/wallet/address';
import { logger } from '@/lib/logger';
import { CONTACT_IDS_KEY, contactKey } from '@/lib/storage/keys';

const AddContactScreen = () => {
    const { showMessage } = useToast();
    const [alias, setAlias] = useState("");
    const [walletAddress, setWalletAddress] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const navigation = useNavigation();
    const params = useLocalSearchParams();
    const colors = useColors();
    const { isDark } = useTheme();
    const inputTextColor = isDark ? 'white' : '#000000';
    const isKeyboardVisible = useKeyboardVisible();
    const { contacts } = useContacts();
    // Computed once against the current contact list, then reused for both
    // the live preview and the saved record - a contact's color is assigned
    // once and never recomputed later.
    const newContactColorKey = useMemo(() => pickUniqueAvatarColorKey(contacts), [contacts]);

    useEffect(() => {
        // This will capture the wallet address when returning from the QR scan
        const unsubscribe = navigation.addListener('focus', () => {
            if (params.walletAddress) {
                setWalletAddress(params.walletAddress as string);
            }
        });

        return unsubscribe;
    }, [navigation, params]);

    // Every action on this screen closes the keyboard first, so nothing it shows, such as an error, is hidden behind it.
    const handleScan = async () => {
        Keyboard.dismiss();
        router.push({ pathname: "/(tabs)/(wallet)/(contacts)/qr-code", params: { isEdit: "false" } });
    };
    
    const applyAddressInput = (text: string) => {
        const address = normalizeAddressInput(text);
        if (address === null) {
            showMessage("Only Base addresses can be used", "error");
            return;
        }
        setWalletAddress(address);
    };
    
    const handlePasteAddress = async () => {
        Keyboard.dismiss();
        try {
            const address = await pasteAddressFromClipboard();
            if (!address) {
                showMessage("Clipboard is empty", "error");
                return;
            }
            applyAddressInput(address);
        } catch (error) {
            logger.error('CLIPBOARD_PASTE_FAILED', { error });
            showMessage("Couldn't read from clipboard", "error");
        }
    };

    const handleAdd = async () => {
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

        const conflict = findContactConflict(contacts, { alias, walletAddress: parsed.address });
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
            // Use UUID for a unique identifier
            const contactId = uuidv4();

            const contactObj = {
                id: contactId,
                alias: alias.trim(),
                walletAddress: parsed.address,
                avatarColorKey: newContactColorKey,
                createdAt: new Date(),
                updatedAt: new Date(),
                transactions:[]
            }

            // // Store individual contact
            await AsyncStorage.setItem(contactKey(contactId), JSON.stringify(contactObj));

            // Maintain an index of all contact IDs
            const existingIds = await AsyncStorage.getItem(CONTACT_IDS_KEY);
            const contactIds = existingIds ? JSON.parse(existingIds) : [];
            contactIds.push(contactId);
            await AsyncStorage.setItem(CONTACT_IDS_KEY, JSON.stringify(contactIds));

            // Optional: Show success message
            showMessage("Contact added successfully", "info");
            router.replace({pathname:'/(tabs)/(wallet)/(contacts)/contact-details', params:{id:contactObj.id,alias:contactObj.alias,avatarColorKey:contactObj.avatarColorKey,walletAddress:contactObj.walletAddress}})
            logger.debug('CONTACT_SAVE_OBJECT', { contactObj });


        } catch (error) {
            logger.error('CONTACT_SAVE_FAILED', { error });
            showMessage("Failed to add contact", "error");
        } finally {
            setIsLoading(false);
            setAlias("");
            setWalletAddress("");
        }
    }
    return (
        <KeyboardScreen>
                {/* Tighter while the keyboard is open, so the fields and buttons fit above it without scrolling. */}
                <ThemedView darkColor='black' className='flex-1'>
                    <View className='w-auto items-center' style={{ marginTop: isKeyboardVisible ? 12 : 32 }}>
                        <ContactAvatar
                            seed={alias}
                            colorKey={newContactColorKey}
                            alias={alias || '?'}
                            size={isKeyboardVisible ? PROFILE_AVATAR_SIZE_COMPACT : PROFILE_AVATAR_SIZE}
                        />
                    </View>
                    <View className='flex-1 gap-y-3' style={{ marginTop: isKeyboardVisible ? 16 : 50 }}>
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
                            <View className='flex-row items-center justify-between mr-5'>
                                <ThemedText lightColor="#000000" darkColor={colors.foreground} className=' ml-6'>Wallet Address</ThemedText>
                                <Pressable onPress={handlePasteAddress} accessibilityRole="button" accessibilityLabel="Paste address from clipboard">
                                    <ThemedText bold style={{ color: colors.primary }}>Paste</ThemedText>
                                </Pressable>
                            </View>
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

                        <View style={{ flexDirection: "row", gap: 12, marginTop: isKeyboardVisible ? 16 : 60, marginBottom: 20 }}>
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
                                onPress={handleAdd}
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
                                accessibilityLabel="Add contact"
                            >
                                {isLoading ? (
                                    <ActivityIndicator color={colors.ctaForeground} />
                                ) : (
                                    <ThemedText style={{ fontSize: 16, fontWeight: "700", color: colors.ctaForeground }}>
                                        Add
                                    </ThemedText>
                                )}
                            </Pressable>
                        </View>
                    </View>

                </ThemedView>
        </KeyboardScreen>
    )
}

export default AddContactScreen;
