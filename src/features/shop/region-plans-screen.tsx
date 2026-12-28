import { useMemo } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, TouchableOpacity } from "react-native";

import { Theme } from "@/theme/colors";
import { useCatalogueByRegion } from "./hooks/use-catalogue";
import { formatBffError } from "@/lib/api/bff/errors";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import DataPackTabGroup from "./components/data-pack-tab-group";
import { useShopFilters } from "./shop-filters-context";
import { applyShopFilters } from "./shop-filters";
import { useSaveBrowsedPlans } from "./last-browsed";

export default function EsimsByRegion() {
  const params = useLocalSearchParams();
  const region = params?.id as string;
  const { data, isLoading, error, refetch } = useCatalogueByRegion(region);
  useSaveBrowsedPlans(region, data?.plans);
  const { filters, isActive, clearFilters } = useShopFilters();

  const filteredPlans = useMemo(
    () => applyShopFilters(data?.plans, filters),
    [data?.plans, filters]
  );

  if (isLoading) {
    return <DataPackTabGroup plans={[]} isLoading containerStyle={styles.container} />;
  }

  if (error) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>{formatBffError(error)}</ThemedText>
        <TouchableOpacity onPress={() => refetch()} style={styles.retry}>
          <ThemedText style={styles.retryLabel}>Try again</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (!data?.plans.length) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>No plans available</ThemedText>
      </ThemedView>
    );
  }

  return (
    <DataPackTabGroup
      plans={filteredPlans}
      allPlans={data.plans}
      containerStyle={styles.container}
      filtersActive={isActive}
      onClearFilters={clearFilters}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Theme.spacing.sm,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  retry: {
    marginTop: 12,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  retryLabel: {
    textDecorationLine: "underline",
  },
});
