import {
  StyleSheet,
  View,
  TouchableOpacity,
  FlatList,
  type ListRenderItem
} from "react-native";

import _map from "lodash/map";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import CountryFlag from "@/components/ui/country-flag";
import { Theme } from "@/theme/colors";
import type { ServiceRegion } from "@/lib/bootstrap/app-bootstrap";
import { useServiceRegions } from "@/lib/bootstrap/use-bootstrap";
import { navigateToESIMsByCountry } from "../shop-navigation";
import { COUNTRY_GRID_GAP, COUNTRY_LABEL_INSET, useCountryGrid } from "../hooks/use-country-grid";

const EmptyListComponent = () => (
  <ThemedText style={{ textAlign: "center", flex: 1, paddingTop: 42 }}>
    No countries found
  </ThemedText>
);

export default function Countries() {
  const list = useServiceRegions()?.countries;
  const { columns, itemWidth } = useCountryGrid();

  const renderItem: ListRenderItem<ServiceRegion> = ({ item, index }: any) => (
    <TouchableOpacity
      onPress={navigateToESIMsByCountry(item?.code)}
      style={{ width: itemWidth, alignItems: "center" }}
      accessibilityRole="button"
      accessibilityLabel={item?.name || "Country"}
    >
      <View key={item?.code || index} style={styles.country}>
        <CountryFlag
          style={styles.flag}
          isoCode={item?.code}
          flagUrl={item?.flag}
          size={80}
        />
        <ThemedText style={[styles.countryLabel, { width: itemWidth - COUNTRY_LABEL_INSET }]}>{item?.name || ""}</ThemedText>
      </View>
    </TouchableOpacity>
  );

  return (
    <ThemedView style={styles.tabWrapper}>
      <View style={styles.countriesWrapper}>
        <FlatList
          // FlatList can't change its column count in place, so a new count remounts it.
          key={columns}
          data={list}
          numColumns={columns}
          renderItem={renderItem}
          columnWrapperStyle={styles.columnWrapperStyle}
          keyExtractor={(item, index) => String(item?.code || index)}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={8}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 100 }}
          style={{ backgroundColor: "transparent" }}
          ListEmptyComponent={EmptyListComponent}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  tabTitle: {
    paddingTop: 12,
    paddingBottom: 24,
  },
  tabWrapper: {
    flex: 1,
    flexDirection: "column",
    alignItems: "center",
    paddingTop: 12,
  },
  countriesWrapper: {
    width: "90%",
    flex: 1,
  },
  country: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Theme.spacing.md,
  },
  countryLabel: {
    paddingTop: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.sm,
    textAlign: "center",
  },
  flag: {
    borderRadius: Theme.borderRadius.medium * 2,
    backgroundColor: "transparent",
  },
  columnWrapperStyle: {
    flexDirection: "row",
    marginBottom: Theme.spacing.md,
    gap: COUNTRY_GRID_GAP,
  },
});
