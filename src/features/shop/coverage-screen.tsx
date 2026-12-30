import React, { useMemo, useState } from "react";
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import SearchBar from "@/components/ui/search-input";
import { CoverageRow, type CountryNetworkEntry } from "./components/coverage-row";
import { searchedCountryCode } from "./country-search";

const SEARCH_THRESHOLD = 3;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      flex: 1,
      paddingTop: 12,
    },
    searchWrapper: {
      paddingHorizontal: 16,
      paddingBottom: 8,
    },
    list: {
      flex: 1,
    },
    emptyText: {
      textAlign: "center",
      paddingVertical: 48,
      fontSize: 14,
      color: colors.mutedForeground,
    },
  });

export default function CoverageScreen() {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bg = colors.background;
  const { data: rawData } = useLocalSearchParams<{ data: string }>();
  const [query, setQuery] = useState("");

  const allEntries = useMemo<CountryNetworkEntry[]>(() => {
    try {
      return JSON.parse(rawData ?? "[]");
    } catch {
      return [];
    }
  }, [rawData]);

  const filtered = useMemo(() => {
    if (!query.trim()) return allEntries;
    const q = query.toLowerCase();
    const code = searchedCountryCode(query);
    const matches = allEntries.filter(
      (entry) =>
        entry.countryCode === code ||
        entry.countryName?.toLowerCase().includes(q) ||
        entry.countryCode?.toLowerCase().includes(q) ||
        entry.networks?.some((n) => n.name?.toLowerCase().includes(q))
    );
    // The country with the searched code goes first; the rest keep their order.
    return matches.sort((a, b) => Number(b.countryCode === code) - Number(a.countryCode === code));
  }, [allEntries, query]);

  const showSearch = allEntries.length > SEARCH_THRESHOLD;

  return (
    <View style={[styles.container, { backgroundColor: bg }]}>
      {showSearch && (
        <View style={styles.searchWrapper}>
          <SearchBar
            placeholder="Search country or network…"
            onSearch={setQuery}
            onClear={() => setQuery("")}
          />
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(item, i) => item.countryCode ?? String(i)}
        renderItem={({ item }) => <CoverageRow entry={item} />}
        style={styles.list}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={8}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.pageMutedForeground }]}>No results for &quot;{query}&quot;</Text>
        }
        contentContainerStyle={{ paddingBottom: 32 }}
      />
    </View>
  );
}
