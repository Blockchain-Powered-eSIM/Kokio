import React, { useCallback, useState, useEffect } from "react";
import { FlatList } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter, useNavigation } from "expo-router";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { ThemedView } from "@/components/themed-view";
import { useKokio } from "@/hooks/use-kokio";
import { useIsShortWindow } from "@/hooks/use-is-short-window";
import { useAuthRelay } from "@/hooks/use-auth-relayer";
import { SafeAreaView } from "react-native-safe-area-context";
import Header from '@/components/navigation/header';
import { HeaderBackControl } from '@/components/navigation/stack-header';
import { purgeAccountLocalState } from '@/lib/auth/purge-account-local-state';
import { CONTACT_SUPPORT_VIEW } from "@/lib/constants/routes";
import type { TabPressNavigation } from "@/lib/navigation";
import { createStyles } from "./settings-styles";
import { MenuItem, type MenuIconName } from "./components/menu-item";
import { AboutContent } from "./components/about-content";
import { ContactContent } from "./components/contact-content";
import { ThemeModePicker } from "./components/theme-mode-picker";
import { DeleteAccountModal } from './components/delete-account-modal';

type SettingsMenuEntry = {
  id: string;
  title: string;
  iconLeft: MenuIconName;
  iconRight: MenuIconName;
  destructive?: boolean;
  action: () => void;
};

export default function MenuScreen() {
  const { logout, deleteAccount } = useAuthRelay();
  const { clearKokioUser } = useKokio();
  const router = useRouter();
  const navigation = useNavigation<TabPressNavigation>();

  const [showAbout, setShowAbout] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bg = colors.background;
  const isShortWindow = useIsShortWindow();

  // Resets to the main menu whenever the Settings tab icon is pressed,
  // including re-tapping while already here, instead of leaving whatever
  // sub-view (About/Contact/Delete Account) was last opened on screen.
  useEffect(() => {
    const unsubscribe = navigation.addListener("tabPress", () => {
      setShowAbout(false);
      setShowContact(false);
      setShowDeleteAccount(false);
    });
    return unsubscribe;
  }, [navigation]);

  // Another screen can open Contact Support directly. The param is cleared so a later visit shows the menu.
  const { view } = useLocalSearchParams<{ view?: string }>();
  useFocusEffect(
    useCallback(() => {
      if (view !== CONTACT_SUPPORT_VIEW) return;
      setShowAbout(false);
      setShowContact(true);
      router.setParams({ view: "" });
    }, [view, router]),
  );

  const menuItems: SettingsMenuEntry[] = [
    {
      id: "2",
      title: "Refer & Earn",
      iconLeft: "gift-outline",
      iconRight: "chevron-forward-outline",
      action: () => router.push("/refer-and-earn"),
    },
    {
      id: "3",
      title: "Privacy Policy",
      iconLeft: "lock-closed-outline",
      iconRight: "chevron-forward-outline",
      action: () => router.push("/privacy-policy"),
    },
    {
      id: "5",
      title: "About",
      iconLeft: "information-circle-outline",
      iconRight: "chevron-forward-outline",
      action: () => setShowAbout(true),
    },
    {
      id: "8",
      title: "Contact Support",
      iconLeft: "headset-outline",
      iconRight: "chevron-forward-outline",
      action: () => setShowContact(true),
    },
    {
      id: "6",
      title: "Logout",
      iconLeft: "log-out-outline",
      iconRight: "chevron-forward-outline",
      action: logout,
    },
    {
      id: "9",
      title: "Delete Account",
      iconLeft: "trash-outline",
      iconRight: "chevron-forward-outline",
      destructive: true,
      action: () => setShowDeleteAccount(true),
    },
    ...(__DEV__ ? ([{
      id: "7",
      title: "Logout and Clear Data",
      iconLeft: "trash-outline",
      iconRight: "chevron-forward-outline",
      action: async () => {
        await clearKokioUser();
        await purgeAccountLocalState();
        await logout();
      },
    }] satisfies SettingsMenuEntry[]) : []),
  ];

  const isSubView = showAbout || showContact;
  const headerTitle = showAbout ? "About" : showContact ? "Contact Support" : "Settings";
  const closeSubView = () => {
    setShowAbout(false);
    setShowContact(false);
  };

  return (
    // Top only, like Home: the tab bar handles the bottom and the tab layout the sides.
    <SafeAreaView style={{ flex: 1, backgroundColor: bg }} edges={["top"]}>
      <Header
        title={headerTitle}
        leftElement={isSubView ? <HeaderBackControl onPress={closeSubView} tintColor={colors.text} /> : undefined}
      />
      <ThemedView style={styles.container}>
        {showAbout ? (
          <AboutContent />
        ) : showContact ? (
          <ContactContent />
        ) : (
          <>
            <FlatList
              data={menuItems}
              renderItem={({ item }) => (
                <MenuItem
                  title={item.title}
                  iconLeft={item.iconLeft}
                  iconRight={item.iconRight}
                  action={item.action}
                />
              )}
              keyExtractor={(item) => item.id}
              style={styles.list}
              ListFooterComponent={isShortWindow ? <ThemeModePicker /> : undefined}
            />
            <DeleteAccountModal
              visible={showDeleteAccount}
              onCancel={() => setShowDeleteAccount(false)}
              onConfirm={async () => {
                await deleteAccount();
                setShowDeleteAccount(false);
              }}
            />
            {!isShortWindow && <ThemeModePicker />}
          </>
        )}
      </ThemedView>
    </SafeAreaView>
  );
}
