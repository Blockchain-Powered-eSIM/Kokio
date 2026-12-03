import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Button } from "./button";
import { useColors } from "@/hooks/use-colors";
import { useTheme } from "@/providers/theme-context";

interface FullScreenLoaderProps {
  color?: string;
  containerStyle?: object;
  /** When set, renders an error state (with Retry/Continue actions) instead of the spinner. */
  error?: unknown;
  onRetry?: () => void;
  onContinue?: () => void;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorContainer: {
    alignItems: "center",
    paddingHorizontal: 32,
  },
  errorTitle: {
    fontSize: 20,
    textAlign: "center",
    marginBottom: 8,
  },
  errorDescription: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    marginBottom: 12,
  },
});

const FullScreenLoader: React.FC<FullScreenLoaderProps> = ({
  color,
  containerStyle,
  error,
  onRetry,
  onContinue,
}) => {
  const colors = useColors();
  const { isDark } = useTheme();
  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background },
        containerStyle,
      ]}
    >
      {error ? (
        <View style={styles.errorContainer}>
          <ThemedText bold style={styles.errorTitle}>
            Couldn&apos;t start the app
          </ThemedText>
          <ThemedText style={[styles.errorDescription, { color: isDark ? colors.foreground : colors.text }]}>
            Check the internet connection and try again.
          </ThemedText>
          {onRetry && (
            <Button onPress={onRetry} style={styles.retryButton}>Retry</Button>
          )}
          {onContinue && (
            <Button variant="outlined" onPress={onContinue}>Continue Anyway</Button>
          )}
        </View>
      ) : (
        <ActivityIndicator size="large" color={color ?? colors.highlight} />
      )}
    </View>
  );
};

export default FullScreenLoader;
