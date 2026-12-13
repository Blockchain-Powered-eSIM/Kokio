import { Stack, router } from "expo-router";
import { View } from "react-native";

import _get from "lodash/get";

import { HEADER_BUTTON_SIZE, HeaderBackControl, stackScreenOptions, useStackHeaderOptions } from "@/components/navigation/stack-header";
import { TopHeader } from "@/components/navigation/header";
import { ServiceStatusBadge } from "@/components/service-status/service-status-badge";
import { ROUTE_NAMES } from "@/lib/constants/routes";
import { routeParam } from "@/lib/navigation";
import CheckoutHeader from "@/features/checkout/components/checkout-header";
import { getServiceRegionsSnapshot } from "@/lib/bootstrap/app-bootstrap";
import { GLOBAL_REGION } from "@/lib/constants/shop";
import { ShopFiltersProvider, useShopFilters } from "@/features/shop/shop-filters-context";
import ShopFilterButton from "@/features/shop/components/shop-filter-button";
import ShopFilterSheet from "@/features/shop/components/shop-filter-sheet";

export default function ShopStack() {
  return (
    <ShopFiltersProvider>
      <ShopStackNavigator />
    </ShopFiltersProvider>
  );
}

function ShopStackNavigator() {
  const { sheetRef } = useShopFilters();
  return (
    <>
      <StackContent />
      <ShopFilterSheet ref={sheetRef} />
    </>
  );
}

function ShopFilterHeaderButton() {
  const { isActive, openFilterSheet } = useShopFilters();
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <ShopFilterButton isActive={isActive} onPress={openFilterSheet} size={HEADER_BUTTON_SIZE} />
      <ServiceStatusBadge />
    </View>
  );
}

function StackContent() {
  const headerOptions = useStackHeaderOptions();
  return (
    <Stack
      screenOptions={({ route }) => ({
        ...headerOptions,
        contentStyle:
          route.name === ROUTE_NAMES.CHECKOUT ? { flex: 1 } : undefined,
      })}
    >
      {/* Same header component as the other tab roots, so the title size and bar height match. */}
      <Stack.Screen name={ROUTE_NAMES.HOME} options={{ header: () => <TopHeader title="Shop" /> }} />
      <Stack.Screen
        name={ROUTE_NAMES.BY_COUNTRY}
        options={({ route }) => {
          const countryConfig = getServiceRegionsSnapshot()?.countryConfig;
          const countryLabel =
            _get(countryConfig, [routeParam(route, "id") ?? "", "name"]) || "";
          return {
            title: countryLabel,
            headerRight: () => <ShopFilterHeaderButton />,
            // Function-valued `options` isn't merged against the Stack's own
            // `screenOptions`, so the shared back control has to be re-specified
            // here - see the COVERAGE screen below for the same pattern.
            headerLeft: stackScreenOptions.headerLeft,
          };
        }}
      />
      <Stack.Screen
        name={ROUTE_NAMES.BY_REGION}
        options={({ route }) => {
          const regionConfig = getServiceRegionsSnapshot()?.regionConfig;
          const id = routeParam(route, "id") ?? "";
          const regionLabel =
            id === GLOBAL_REGION.code
              ? GLOBAL_REGION.name
              : _get(regionConfig, [id, "name"]) || "";

          return {
            title: regionLabel,
            headerRight: () => <ShopFilterHeaderButton />,
            headerLeft: stackScreenOptions.headerLeft,
          };
        }}
      />
      <Stack.Screen
        name={ROUTE_NAMES.MULTI_COUNTRY}
        options={{
          title: "Plans for countries",
          headerRight: () => <ShopFilterHeaderButton />,
        }}
      />
      <Stack.Screen
        name={ROUTE_NAMES.CHECKOUT}
        options={({ route }) => ({
          header: () => <CheckoutHeader eSimDetails={routeParam(route, "item")} />,
        })}
      />
      <Stack.Screen
        name={ROUTE_NAMES.COVERAGE}
        options={({ route }) => ({
          title: "Network Coverage",
          // From Orders the stack has no meaningful previous screen, so go to the orders tab explicitly.
          headerLeft:
            routeParam(route, "from") === "orders"
              ? ({ tintColor }) => (
                  <HeaderBackControl
                    tintColor={tintColor}
                    onPress={() => router.navigate("/(tabs)/orders")}
                  />
                )
              : stackScreenOptions.headerLeft,
        })}
      />
    </Stack>
  );
}
