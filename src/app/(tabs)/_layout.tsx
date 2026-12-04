import React from "react";
import { StyleSheet, Platform } from "react-native";
import { Tabs, router, useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Theme } from "@/theme/colors";
import { useNavBarInset } from "@/hooks/use-bottom-inset";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";
import { ROUTE_NAMES } from "@/lib/constants/routes";
import { MAX_CONTENT_WIDTH } from "@/lib/constants/layout";
import { getRouteNameFromSegments, getIsTabBarVisible } from "@/lib/navigation";
import { TabBarIcon } from "@/components/navigation/tab-bar-icon";
import { HeaderBackControl } from "@/components/navigation/stack-header";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { useBffHealth } from "@/hooks/use-bff-health";

const createStyles = (colors: Palette) => StyleSheet.create({
  tabBar: {
    backgroundColor: colors.secondaryBackground,
    borderTopColor: colors.border,
    height: 60,
    paddingBottom: Theme.spacing.xs,
  },
  tabBarIcon: {
    marginTop: Theme.spacing.xs,
  },
  scene: {
    width: "100%",
    alignSelf: "center",
  },
});

export default function TabLayout() {
  const navBarInset = useNavBarInset();
  const { isHealthy } = useBffHealth();
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const headerBackground = colors.background;
  const headerText = colors.headerText;
  const segments = useSegments();
  const tabBarVisible = getIsTabBarVisible(getRouteNameFromSegments(segments));
  // Screens stay inside the side safe areas (iPhone Duo's outer screen has its camera and clock on the right),
  // then stop at MAX_CONTENT_WIDTH and sit centred, matching useContentWidth. The tab bar stays full width.
  const { left, right } = useSafeAreaInsets();
  const sceneStyle = [
    styles.scene,
    { maxWidth: MAX_CONTENT_WIDTH + left + right, paddingLeft: left, paddingRight: right },
  ];
  return (
    <Tabs
      screenOptions={() => {
        return {
          tabBarActiveTintColor: colors.highlight,
          tabBarInactiveTintColor: colors.inactive,
          tabBarStyle: tabBarVisible
          ? [
              styles.tabBar,
              {
                backgroundColor: colors.secondaryBackground,
                // iOS does not hav a nav bar to account against
                height: 60 + (Platform.OS === "android" ? navBarInset : 0),
                paddingBottom: Theme.spacing.xs + (Platform.OS === "android" ? navBarInset : 0),
              },
            ]
          : { display: "none" },
          tabBarShowLabel: false,
          headerShown: false,
          sceneStyle,
        };
      }}
    >
      <Tabs.Screen
        name={ROUTE_NAMES.HOME}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon
              name={focused ? "home" : "home-outline"}
              color={color}
              style={styles.tabBarIcon}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ROUTE_NAMES.SHOP}
        options={{
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon
              name={focused ? "cart" : "cart-outline"}
              color={color}
              style={styles.tabBarIcon}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ROUTE_NAMES.WALLET}
        options={{
          headerShown: false,
          title: "eSIM Wallet",
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon
              name={focused ? "wallet" : "wallet-outline"}
              color={color}
              style={styles.tabBarIcon}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ROUTE_NAMES.ORDERS}
        options={{
          title: "Orders",
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon
              name={focused ? "receipt" : "receipt-outline"}
              color={color}
              style={styles.tabBarIcon}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ROUTE_NAMES.SETTINGS}
        options={{
          tabBarIcon: ({ color, focused }) => (
            <TabBarIcon
              name={focused ? "menu" : "menu-outline"}
              color={color}
              style={styles.tabBarIcon}
            />
          ),
        }}
      />
      <Tabs.Screen
        name={ROUTE_NAMES.INSTALLATION}
        options={{
          // In Expo Router 58, `href: null` marks the tab `hidden`, and a focused hidden tab is redirected to the initial tab (Home)
          tabBarItemStyle: { display: "none" },
          headerShown: true,
          title: "Install eSIM",
          headerTitleAlign: "center",
          headerStyle: { backgroundColor: headerBackground },
          headerTintColor: headerText,
          headerTitleStyle: { fontFamily: "Lexend", fontSize: 18, fontWeight: "400", color: headerText },
          headerLeft: ({ tintColor }) => (
            <HeaderBackControl
              tintColor={tintColor}
              onPress={() => router.navigate("/(tabs)/orders")}
            />
          ),
          // Only while there is an issue: iOS draws an empty glass circle for any headerRight.
          headerRight: isHealthy ? undefined : () => <ServiceStatusBadge />,
        }}
      />
    </Tabs>
  );
}
