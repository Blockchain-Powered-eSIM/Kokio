import { useMemo, useState } from "react";
import { StyleSheet, FlatList, StyleProp, View, ViewStyle } from "react-native";

import _sortBy from "lodash/sortBy";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Button } from "@/components/ui/button";
import { Theme } from "@/theme/colors";
import { useBottomInset } from "@/hooks/use-bottom-inset";
import EsimItemSkeleton from "@/components/ui/esim-item-skeleton";
import { PLAN_TYPES, PLAN_TYPE_LABELS } from "@/lib/constants/checkout";

import ESIMItem, { Esim } from "@/components/ui/esim-item";
import { useShopFilters } from "../shop-filters-context";
import TabBar from "./tab-bar";

const PLANS_PER_PAGE = 20;

const PLAN_TYPE_TABS =[PLAN_TYPES.DATA_CALLS_SMS, PLAN_TYPES.DATA].map((key) => ({
  key,
  title: PLAN_TYPE_LABELS[key],
}));

const EmptyListComponent = ({
  filtersActive,
  onClearFilters,
}: {
  filtersActive: boolean;
  onClearFilters?: () => void;
}) => {

  if (!filtersActive) {
    return <ThemedText style={styles.emptyText}>No Plans found</ThemedText>;
  }

  return (
    <ThemedView style={styles.emptyFilteredContainer}>
      <ThemedText style={styles.emptyText}>No plans match these filters</ThemedText>
      {!!onClearFilters && (
        <Button size="medium" variant="outlined" onPress={onClearFilters} style={styles.clearFiltersButton}>
          Clear filters
        </Button>
      )}
    </ThemedView>
  );
};

const ESIMsFlatListComponent = ({
  esims,
  isLoading,
  filtersActive,
  onClearFilters,
}: {
  esims: Esim[];
  isLoading: boolean;
  filtersActive: boolean;
  onClearFilters?: () => void;
}) => {
  const bottomInset = useBottomInset();
  const [visibleCount, setVisibleCount] = useState(PLANS_PER_PAGE);
  return isLoading ? (
    <FlatList
      data={[1, 2, 3, 4, 5]}
      renderItem={() => (
        <EsimItemSkeleton containerStyle={styles.eSimItemContainer} />
      )}
      keyExtractor={(_, index) => index.toString()}
      contentContainerStyle={[styles.flatListContainer, { paddingBottom: bottomInset }]}
      style={{ backgroundColor: "transparent" }}
    />
  ) : (
    <FlatList
      data={esims.slice(0, visibleCount)}
      renderItem={({ item }) => (
        <ESIMItem
          item={item}
          showBuyButton
          containerStyle={styles.eSimItemContainer}
        />
      )}
      keyExtractor={(item, index) => item.catalogueId || index.toString()}
      contentContainerStyle={[styles.flatListContainer, { paddingBottom: bottomInset }]}
      ListEmptyComponent={() => (
        <EmptyListComponent filtersActive={filtersActive} onClearFilters={onClearFilters} />
      )}
      ListFooterComponent={
        esims.length > visibleCount ? (
          <Button
            variant="plain"
            size="medium"
            icon="add-circle-outline"
            onPress={() => setVisibleCount((count) => count + PLANS_PER_PAGE)}
            style={styles.showMoreButton}
          >
            Show more plans
          </Button>
        ) : undefined
      }
      style={{ backgroundColor: "transparent" }}
    />
  );
};
const ESIMsFlatList = ESIMsFlatListComponent;

function DataPackTabGroup({
  plans,
  allPlans = plans,
  containerStyle,
  isLoading = false,
  filtersActive = false,
  onClearFilters,
}: {
  plans: Esim[];
  // Before filters. Decides which tabs show, so a filter that empties one does not remove it.
  allPlans?: Esim[];
  containerStyle?: StyleProp<ViewStyle>;
  isLoading?: boolean;
  filtersActive?: boolean;
  onClearFilters?: () => void;
}) {
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const { planType } = useShopFilters().filters;
  // Choosing a plan type in the filters leaves one type, so no tabs.
  const tabs = PLAN_TYPE_TABS.filter(
    (tab) => (planType === "ANY" || planType === tab.key) && allPlans.some((plan) => plan.planType === tab.key),
  );
  // Until the user picks a tab, the first one with plans left after filters is open.
  const openType = selectedType ?? tabs.find((tab) => plans.some((plan) => plan.planType === tab.key))?.key;
  const selectedIndex = Math.max(0, tabs.findIndex((tab) => tab.key === openType));
  const shownType = tabs[selectedIndex]?.key;

  const shownPlans = useMemo(
    () =>
      // BACKUP plans stay after ACTIVE ones; each group is still price-sorted.
      _sortBy(
        plans.filter((plan) => plan.planType === shownType),
        [(p) => (p.planStatus === "BACKUP" ? 1 : 0), "actualSellingPrice"],
      ),
    [plans, shownType]
  );

  return (
    <ThemedView style={[styles.container, containerStyle]}>
      {tabs.length > 1 && (
        <View style={styles.tabs}>
          <TabBar navigationState={{ index: selectedIndex, routes: tabs }} jumpTo={setSelectedType} />
        </View>
      )}
      <ESIMsFlatList
        // A new list whenever the plans change, so each tab and filter opens at the top with the first page.
        key={shownPlans.map((plan) => plan.catalogueId).join()}
        esims={shownPlans}
        isLoading={isLoading}
        filtersActive={filtersActive}
        onClearFilters={onClearFilters}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Theme.spacing.sm,
  },
  tabs: {
    marginBottom: Theme.spacing.sm,
  },
  flatListContainer: {
    paddingTop: Theme.spacing.xs,
    display: "flex",
    flexDirection: "column",
    gap: Theme.spacing.sm,
  },
  eSimItemContainer: {
    paddingHorizontal: 8,
  },
  emptyText: {
    textAlign: "center",
    paddingTop: 42,
    flex: 1,
  },
  emptyFilteredContainer: {
    flex: 1,
    alignItems: "center",
  },
  clearFiltersButton: {
    marginTop: 12,
  },
  showMoreButton: {
    marginTop: Theme.spacing.sm,
    marginBottom: Theme.spacing.md,
  },
});

export default DataPackTabGroup;
