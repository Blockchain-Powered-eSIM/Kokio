import { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button, ButtonRow } from "@/components/ui/button";
import { Theme } from "@/theme/colors";
import type { Palette } from "@/theme/colors";
import { useColors } from "@/hooks/use-colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useBottomInset } from "@/hooks/use-bottom-inset";
import { MAX_CONTENT_WIDTH } from "@/lib/constants/layout";
import { useShopFilters } from "../shop-filters-context";
import {
  DATA_FILTER_OPTIONS,
  PLAN_TYPE_FILTER_OPTIONS,
  PRICE_FILTER_OPTIONS,
  VALIDITY_FILTER_OPTIONS,
  DEFAULT_SHOP_FILTERS,
  type DataFilterKey,
  type PlanTypeFilterKey,
  type PriceFilterKey,
  type ShopFilters,
  type ShopFilterSheetHandle,
  type ValidityFilterKey,
} from "../shop-filters";

export type { ShopFilterSheetHandle };

// The options scroll past this share of the window, so the buttons below them stay on screen.
const MAX_OPTIONS_HEIGHT_RATIO = 0.7;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: "flex-end",
    },
    sheet: {
      width: "100%",
      maxWidth: MAX_CONTENT_WIDTH,
      alignSelf: "center",
      backgroundColor: colors.sheetBackground,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
    },
    handle: {
      alignSelf: "center",
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.handle,
      marginTop: 10,
      marginBottom: 4,
    },
    sheetContent: {
      paddingHorizontal: 20,
      paddingTop: 8,
    },
    sheetHeaderRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 16,
    },
    sectionTitle: {
      marginTop: 20,
      marginBottom: 10,
      color: colors.text,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      paddingVertical: 8,
      paddingHorizontal: 14,
      borderRadius: Theme.borderRadius.large,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.inactive,
    },
    chipSelected: {
      backgroundColor: colors.highlight,
      borderColor: colors.highlight,
    },
    chipLabel: {
      color: colors.text,
    },
    chipLabelSelected: {
      // The selected chip uses the Pay button colour, so its text does too.
      color: colors.commitForeground,
      fontWeight: "600",
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 28,
    },
  });

const FilterChipRow = <K extends string>({
  options,
  selected,
  onSelect,
  styles,
}: {
  options: { key: K; label: string }[];
  selected: K;
  onSelect: (key: K) => void;
  styles: ReturnType<typeof createStyles>;
}) => (
  <View style={styles.chipRow}>
    {options.map((option) => {
      const isSelected = option.key === selected;
      return (
        <Pressable
          key={option.key}
          onPress={() => onSelect(option.key)}
          style={[styles.chip, isSelected && styles.chipSelected]}
          accessibilityRole="button"
          accessibilityState={{ selected: isSelected }}
          accessibilityLabel={option.label}
        >
          <ThemedText style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}>
            {option.label}
          </ThemedText>
        </Pressable>
      );
    })}
  </View>
);

const ShopFilterSheet = forwardRef<ShopFilterSheetHandle>((_, ref) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const bottomInset = useBottomInset(20);
  const { height: windowHeight } = useWindowDimensions();
  const { filters, setFilters, clearFilters } = useShopFilters();

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<ShopFilters>(filters);

  useImperativeHandle(
    ref,
    () => ({
      open: () => {
        setDraft(filters);
        setIsOpen(true);
      },
    }),
    [filters]
  );

  const handleClose = useCallback(() => setIsOpen(false), []);

  const handleApply = useCallback(() => {
    setFilters(draft);
    setIsOpen(false);
  }, [draft, setFilters]);

  const handleClearAll = useCallback(() => {
    setDraft(DEFAULT_SHOP_FILTERS);
    clearFilters();
    setIsOpen(false);
  }, [clearFilters]);

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <Pressable style={styles.backdrop} onPress={handleClose} accessibilityLabel="Close filters">
        {/* Swallows the backdrop's onPress so tapping the sheet itself doesn't close it. */}
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <ScrollView
              style={{ maxHeight: windowHeight * MAX_OPTIONS_HEIGHT_RATIO }}
              contentContainerStyle={styles.sheetContent}
              alwaysBounceVertical={false}
            >
              <View style={styles.sheetHeaderRow}>
                <ThemedText variant="xl" style={{ color: colors.text }}>
                  Filter Plans
                </ThemedText>
              </View>

              <ThemedText variant="smb" style={styles.sectionTitle}>
                Price
              </ThemedText>
              <FilterChipRow<PriceFilterKey>
                options={PRICE_FILTER_OPTIONS}
                selected={draft.price}
                onSelect={(key) => setDraft((prev) => ({ ...prev, price: key }))}
                styles={styles}
              />

              <ThemedText variant="smb" style={styles.sectionTitle}>
                Plan Type
              </ThemedText>
              <FilterChipRow<PlanTypeFilterKey>
                options={PLAN_TYPE_FILTER_OPTIONS}
                selected={draft.planType}
                onSelect={(key) => setDraft((prev) => ({ ...prev, planType: key }))}
                styles={styles}
              />

              <ThemedText variant="smb" style={styles.sectionTitle}>
                Data
              </ThemedText>
              <FilterChipRow<DataFilterKey>
                options={DATA_FILTER_OPTIONS}
                selected={draft.data}
                onSelect={(key) => setDraft((prev) => ({ ...prev, data: key }))}
                styles={styles}
              />

              <ThemedText variant="smb" style={styles.sectionTitle}>
                Validity
              </ThemedText>
              <FilterChipRow<ValidityFilterKey>
                options={VALIDITY_FILTER_OPTIONS}
                selected={draft.validity}
                onSelect={(key) => setDraft((prev) => ({ ...prev, validity: key }))}
                styles={styles}
              />

            </ScrollView>
            <View style={[styles.footer, { paddingBottom: bottomInset }]}>
              <ButtonRow>
                <Button variant="outlined" onPress={handleClearAll} accessibilityLabel="Clear all filters">
                  Clear all
                </Button>
                <Button onPress={handleApply} accessibilityLabel="Apply filters">Apply</Button>
              </ButtonRow>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
});

ShopFilterSheet.displayName = "ShopFilterSheet";

export default ShopFilterSheet;
