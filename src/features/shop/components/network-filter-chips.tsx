import { Pressable, ScrollView, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Theme } from "@/theme/colors";
import type { Palette } from "@/theme/colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 8,
    },
    chip: {
      minHeight: 36,
      justifyContent: "center",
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
  });

type NetworkFilterChipsProps = {
  options: string[];
  selected: string | null;
  onSelect: (network: string | null) => void;
  containerStyle?: StyleProp<ViewStyle>;
};

const NetworkFilterChips = ({
  options,
  selected,
  onSelect,
  containerStyle,
}: NetworkFilterChipsProps) => {
  const styles = useThemedStyles(createStyles);

  if (options.length <= 1) return null;

  const allSelected = selected === null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={containerStyle}
      contentContainerStyle={styles.row}
    >
      <Pressable
        onPress={() => onSelect(null)}
        style={[styles.chip, allSelected && styles.chipSelected]}
        accessibilityRole="button"
        accessibilityState={{ selected: allSelected }}
        accessibilityLabel="All networks"
      >
        <ThemedText style={[styles.chipLabel, allSelected && styles.chipLabelSelected]}>
          All
        </ThemedText>
      </Pressable>
      {options.map((network) => {
        const isSelected = network === selected;
        return (
          <Pressable
            key={network}
            onPress={() => onSelect(network)}
            style={[styles.chip, isSelected && styles.chipSelected]}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`Filter by network: ${network}`}
          >
            <ThemedText style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}>
              {network}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

export default NetworkFilterChips;
