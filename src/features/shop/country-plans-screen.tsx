import { useMemo, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { StyleSheet, TouchableOpacity } from "react-native";

import { Theme } from "@/theme/colors";
import { useCatalogue } from "./hooks/use-catalogue";
import { formatBffError } from "@/lib/api/bff/errors";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import DataPackTabGroup from "./components/data-pack-tab-group";
import { useShopFilters } from "./shop-filters-context";
import { applyShopFilters } from "./shop-filters";
import { filterPlansByNetwork, getNetworkOptions } from "./plan-networks";
import NetworkFilterChips from "./components/network-filter-chips";
import { useSaveBrowsedPlans } from "./last-browsed";

function EsimsByCountryContent({ countryCode }: { countryCode: string }) {
  const { filters, isActive, clearFilters } = useShopFilters();
  const [selectedNetwork, setSelectedNetwork] = useState<string | null>(null);
  const { data, isLoading, error, refetch } = useCatalogue(countryCode, isActive || selectedNetwork !== null);
  useSaveBrowsedPlans(countryCode, data?.plans);

  const networkOptions = useMemo(
    () => getNetworkOptions(data?.plans, countryCode),
    [data?.plans, countryCode]
  );

  // Derived so a stale selection (e.g. after options change) never filters to nothing.
  const effectiveNetwork = useMemo(
    () =>
      selectedNetwork !== null &&
      networkOptions.some((n) => n.toLowerCase() === selectedNetwork.toLowerCase())
        ? selectedNetwork
        : null,
    [selectedNetwork, networkOptions]
  );

  const filteredPlans = useMemo(
    () =>
      applyShopFilters(filterPlansByNetwork(data?.plans ?? [], countryCode, effectiveNetwork), filters),
    [data?.plans, countryCode, effectiveNetwork, filters]
  );

  const handleClearFilters = () => {
    clearFilters();
    setSelectedNetwork(null);
  };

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

  if (!isLoading && !data?.plans.length) {
    return (
      <ThemedView style={styles.center}>
        <ThemedText>No plans available</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.content}>
      <NetworkFilterChips
        options={networkOptions}
        selected={effectiveNetwork}
        onSelect={setSelectedNetwork}
        containerStyle={styles.chips}
      />
      <DataPackTabGroup
        plans={filteredPlans}
        allPlans={data?.plans}
        isLoading={isLoading}
        containerStyle={styles.container}
        filtersActive={isActive || effectiveNetwork !== null}
        onClearFilters={handleClearFilters}
      />
    </ThemedView>
  );
}

// Keyed by country so network state resets on route param change.
function EsimsByCountry() {
  const params = useLocalSearchParams();
  const countryCode = params?.id as string;
  return <EsimsByCountryContent key={countryCode} countryCode={countryCode} />;
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  chips: {
    flexGrow: 0,
    marginTop: Theme.spacing.lg,
  },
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

export default EsimsByCountry;
