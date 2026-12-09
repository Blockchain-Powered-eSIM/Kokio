import { useEffect, useMemo, useState } from "react";
import { StyleSheet } from "react-native";
import { SceneMap, TabView } from "react-native-tab-view";
import { useNavigation } from "expo-router";

import _debounce from "lodash/debounce";

import { ThemedView } from "@/components/themed-view";
import { Theme } from "@/theme/colors";
import { useTheme } from "@/providers/theme-context";
import { useColors } from "@/hooks/use-colors";
import { useContentWidth } from "@/hooks/use-content-width";
import SearchInput from "@/components/ui/search-input";
import TabBar from "./components/tab-bar";
import ShopFilterButton from "./components/shop-filter-button";
import { useShopFilters } from "./shop-filters-context";
import type { TabPressNavigation } from "@/lib/navigation";

import Countries from "./components/countries-tab";
import Global from "./components/global-tab";
import Regions from "./components/regions-tab";
import SearchResult from "./components/search-results";
import Custom from "./components/custom-tab";

const TOP_TAB_ROUTES = [
  { key: "Countries", title: "Countries" },
  { key: "Regions", title: "Regions" },
  { key: "Global", title: "Global" },
  { key: "Custom", title: "Special" },
];

const GLOBAL_TAB_INDEX = TOP_TAB_ROUTES.findIndex((route) => route.key === "Global");

const renderOtherScene = SceneMap({
  Countries,
  Regions,
  Custom,
});

const TabsNavigator = () => {
  const { isDark } = useTheme();
  const bg = useColors().background;
  const contentWidth = useContentWidth();
  const [index, setIndex] = useState(0);
  return (
    <TabView
      navigationState={{ index, routes: TOP_TAB_ROUTES }}
      // Every tab is rendered up front, so Global is told when it is the one on screen.
      renderScene={(props) =>
        props.route.key === "Global" ? <Global isActive={index === GLOBAL_TAB_INDEX} /> : renderOtherScene(props)
      }
      onIndexChange={setIndex}
      initialLayout={{ width: contentWidth }}
      renderTabBar={(props) => <TabBar {...props} />}
      style={{ backgroundColor: isDark ? "transparent" : bg }}
    />
  );
};

const Shop = () => {
  const [searchText, setSearchText] = useState<string>("");
  const [topTabResetKey, setTopTabResetKey] = useState(0);
  const [searchResetKey, setSearchResetKey] = useState(0);
  const navigation = useNavigation<TabPressNavigation>();
  const { isActive: filtersActive, openFilterSheet } = useShopFilters();

  const debouncedOnSearch = useMemo(() => _debounce(setSearchText, 500), []);

  useEffect(() => () => debouncedOnSearch.cancel(), [debouncedOnSearch]);

  // tabPress bubbles up to the nearest ancestor tab navigator (the bottom
  // Tabs), so this fires whenever the Shop tab icon is pressed, including
  // when switching back into Shop from a different tab. Remounting
  // TabsNavigator (via the key bump) resets it to its first screen
  // (Countries) instead of silently keeping whatever top-tab (Regions/
  // Global/Special) was last active, and the search is cleared with it.
  useEffect(() => {
    // This screen sits in a stack inside the Tabs navigator; "tabPress" still reaches it.
    const unsubscribe = navigation.addListener("tabPress", () => {
      debouncedOnSearch.cancel();
      setSearchText("");
      setSearchResetKey((key) => key + 1);
      setTopTabResetKey((key) => key + 1);
    });
    return unsubscribe;
  }, [navigation, debouncedOnSearch]);

  return (
    <ThemedView style={styles.shopContainer}>
      {/* The filter sheet is mounted in the Shop stack's _layout.tsx, not here: the top tabs below
          re-layout on every switch, which used to leave the sheet stuck mid-open.
          openFilterSheet() reaches it through ShopFiltersContext. */}
      <SearchInput
        key={searchResetKey}
        onSearch={debouncedOnSearch}
        onClear={setSearchText}
        containerStyle={styles.searchInput}
        rightElement={<ShopFilterButton isActive={filtersActive} onPress={openFilterSheet} />}
      />
      <ThemedView style={styles.container}>
        {searchText ? (
          <SearchResult searchText={searchText} />
        ) : (
          <TabsNavigator key={topTabResetKey} />
        )}
      </ThemedView>
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, marginTop: 12 },
  shopContainer: {
    paddingRight: Theme.spacing.sm,
    paddingLeft: Theme.spacing.sm,
    flex: 1,
  },
  // Full width, so it lines up with the Countries / Regions / Global / Special bar below.
  searchInput: {
    alignSelf: "stretch",
  },
});

export default Shop;
