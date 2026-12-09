import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { useColors } from "@/hooks/use-colors";
import { Theme } from "@/theme/colors";
import { Button } from "@/components/ui/button";

type BackupPlansFooterProps = {
  onPress: () => void;
  isLoading: boolean;
  isError: boolean;
};

const BackupPlansFooter = ({ onPress, isLoading, isError }: BackupPlansFooterProps) => {
  const colors = useColors();

  return (
    <View style={styles.container}>
      {isError ? (
        <ThemedText style={[styles.errorText, { color: colors.mutedForeground }]}>
          {"Couldn't load more plans"}
        </ThemedText>
      ) : null}
      <Button
        variant="plain"
        size="medium"
        onPress={onPress}
        loading={isLoading}
        icon={isError ? "refresh" : "add-circle-outline"}
      >
        {isError ? "Try again" : "Show more plans"}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: Theme.spacing.sm,
    paddingBottom: Theme.spacing.md,
  },
  errorText: {
    textAlign: "center",
    marginBottom: Theme.spacing.sm,
  },
});

export default BackupPlansFooter;
