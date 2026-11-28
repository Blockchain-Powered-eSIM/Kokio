import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import _lowerCase from "lodash/lowerCase";
import _trim from "lodash/trim";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import DataPackTabGroup from "./components/data-pack-tab-group";
import SearchInput from "@/components/search-input";
import { Theme } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";
import { useMultiCountryPlans } from "./hooks/use-multi-country-plans";
import { useShopFilters } from "./shop-filters-context";
import { applyShopFilters } from "./shop-filters";
import type { ServiceRegion } from "@/lib/bootstrap/app-bootstrap";
import { useServiceRegions } from "@/lib/bootstrap/use-bootstrap";

const MAX_SUGGESTIONS = 8;

export default function MultiCountryPlans() {
  const colors = useColors();
  const { isDark } = useTheme();
  const [query, setQuery] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);

  const serviceRegions = useServiceRegions();
  const countries = useMemo<ServiceRegion[]>(() => serviceRegions?.countries ?? [], [serviceRegions]);
  const countryNames = useMemo(
    () => new Map(countries.map((c) => [c.code, c.name])),
    [countries],
  );

  const normalisedQuery = _lowerCase(_trim(query));
  const suggestions = useMemo(() => {
    if (!normalisedQuery) return [];
    return countries
      .filter((c) => !selected.includes(c.code) && _lowerCase(c.name).includes(normalisedQuery))
      .slice(0, MAX_SUGGESTIONS);
  }, [countries, normalisedQuery, selected]);

  const { matches, isLoading, isError, refetch } = useMultiCountryPlans(selected);
  // Only plans that cover every selected country — partial matches are left out entirely.
  const fullMatches = matches.filter((m) => m.coveredCount === selected.length);
  const { filters, isActive: filtersActive, clearFilters } = useShopFilters();
  const filteredPlans = useMemo(
    () => applyShopFilters(fullMatches.map((m) => m.plan), filters),
    [fullMatches, filters]
  );

  const toggle = (code: string) =>
    setSelected((current) =>
      current.includes(code) ? current.filter((c) => c !== code) : [...current, code],
    );

  const summary =
    selected.length === 0
      ? "Pick the countries you'll travel to."
      : isLoading
        ? "Finding plans…"
        : fullMatches.length > 0
          ? `${fullMatches.length} ${fullMatches.length === 1 ? "plan covers" : "plans cover"} all ${selected.length} countries.`
          : `No plan covers all ${selected.length} countries.`;

  return (
    <ThemedView style={styles.container}>
      <SearchInput key={inputKey} placeholder="Search countries" onSearch={setQuery} onClear={setQuery} />

      {suggestions.length > 0 && (
        <View style={styles.chipRow}>
          {suggestions.map((c) => (
            <Pressable
              key={c.code}
              onPress={() => {
                toggle(c.code);
                setQuery("");
                setInputKey((key) => key + 1);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Add ${c.name}`}
              style={[styles.chip, { backgroundColor: colors.surface }]}
            >
              <ThemedText>{c.name}</ThemedText>
            </Pressable>
          ))}
        </View>
      )}

      {selected.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.selectedScroll}
          contentContainerStyle={styles.selectedRow}
        >
          {selected.map((code) => (
            <Pressable
              key={code}
              onPress={() => toggle(code)}
              accessibilityRole="button"
              accessibilityLabel={`Remove ${countryNames.get(code) ?? code}`}
              style={[styles.chip, { backgroundColor: colors.primary }]}
            >
              <ThemedText style={{ color: colors.primaryForeground }}>
                {countryNames.get(code) ?? code}
              </ThemedText>
              <Ionicons name="close" size={14} color={colors.primaryForeground} />
            </Pressable>
          ))}
        </ScrollView>
      )}

      <ThemedText style={[styles.summary, { color: isDark ? colors.mutedForeground : colors.text }]}>{summary}</ThemedText>

      {selected.length > 0 && isError ? (
        <Pressable onPress={refetch} accessibilityRole="button" style={styles.retry}>
          <ThemedText style={styles.retryLabel}>Couldn&apos;t load plans. Try again</ThemedText>
        </Pressable>
      ) : null}

      {selected.length > 0 && (
        <DataPackTabGroup
          plans={filteredPlans}
          isLoading={isLoading}
          filtersActive={filtersActive}
          onClearFilters={clearFilters}
          containerStyle={styles.results}
        />
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Theme.spacing.sm,
    paddingTop: Theme.spacing.sm,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  selectedScroll: {
    flexGrow: 0,
  },
  selectedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  summary: {
    marginTop: 12,
    fontSize: 13,
  },
  retry: {
    marginTop: 8,
    alignSelf: "center",
  },
  retryLabel: {
    textDecorationLine: "underline",
  },
  results: {
    flex: 1,
    paddingHorizontal: 0,
  },
});
