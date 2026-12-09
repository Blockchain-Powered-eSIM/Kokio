import React, { useState, useCallback, type ReactNode } from "react";
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  StyleProp,
  ViewStyle,
  TextStyle,
} from "react-native";

import Ionicons from "@expo/vector-icons/Ionicons";
import { useColors } from "@/hooks/use-colors";
import { Theme } from "@/theme/colors";
import { useThemedStyles } from "@/hooks/use-themed-styles";
import type { Palette } from "@/theme/colors";

const ICON_SIZE = 28;

const createStyles = (colors: Palette) => StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Theme.spacing.sm,
    // Same height as the Shop tab bar and a 44 pt icon button, so a right element fits without growing the bar.
    minHeight: 44,
    paddingHorizontal: 12,
    alignSelf: "center",
    shadowColor: colors.background,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  searchIconContainer: {
    marginRight: 10,
  },
  input: {
    width: "100%",
    flex: 1,
  },
  clearButton: {
    padding: Theme.spacing.xs,
  },
  // Pulls a 44 pt button toward the edge so its icon sits as far from the right as the search icon does from the left.
  rightElement: {
    marginRight: -Theme.spacing.sm,
  },
});

const SearchBar = ({
  placeholder = "Search...",
  onSearch,
  onClear,
  containerStyle,
  inputStyle,
  rightElement,
}: {
  placeholder?: string;
  onSearch: (text: string) => void;
  onClear: (text: string) => void;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  /** Drawn inside the bar at its right end, after the clear button. */
  rightElement?: ReactNode;
}) => {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();
  const inputBg = colors.input;
  const foreground = colors.foreground;
  const [searchText, setSearchText] = useState("");

  const handleTextChange = useCallback(
    (text: string) => {
      setSearchText(text);
      if (onSearch) {
        onSearch(text);
      }
    },
    [setSearchText, onSearch]
  );

  const handleClear = useCallback(() => {
    setSearchText("");
    if (onClear) {
      onClear("");
    }
  }, [setSearchText, onClear]);

  return (
    <View style={[styles.container, { backgroundColor: inputBg }, containerStyle]}>
      <View style={styles.searchIconContainer}>
        <Ionicons name="search" size={ICON_SIZE} color={foreground} />
      </View>
      <TextInput
        style={[styles.input, { color: foreground }, inputStyle]}
        placeholder={placeholder}
        value={searchText}
        onChangeText={handleTextChange}
        placeholderTextColor={foreground}
        accessibilityLabel={placeholder}
      />
      {searchText.length > 0 && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={handleClear}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close" size={ICON_SIZE} color={foreground} />
        </TouchableOpacity>
      )}
      {rightElement && <View style={styles.rightElement}>{rightElement}</View>}
    </View>
  );
};

export default SearchBar;
