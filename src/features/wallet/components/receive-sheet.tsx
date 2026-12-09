import React, { forwardRef } from "react";
import BottomSheet, { BottomSheetView, BottomSheetBackdrop } from "@gorhom/bottom-sheet";

import { ThemedText } from "@/components/themed-text";
import { useColors } from "@/hooks/use-colors";
import { ReceivePanel } from "./receive-panel";

interface ReceiveSheetProps {
  address: string;
}

export const ReceiveSheet = forwardRef<BottomSheet, ReceiveSheetProps>(({ address }, ref) => {
  const colors = useColors();

  return (
    <BottomSheet
      ref={ref}
      index={-1}
      enableDynamicSizing
      enablePanDownToClose
      backgroundStyle={{ backgroundColor: colors.sheetBackground }}
      backdropComponent={(props) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      )}
    >
      <BottomSheetView style={{ padding: 20, alignItems: "center" }}>
        <ThemedText lightColor={colors.text} bold variant="xl">Receive</ThemedText>
        <ReceivePanel address={address} marginTop={8} />
      </BottomSheetView>
    </BottomSheet>
  );
});

ReceiveSheet.displayName = "ReceiveSheet";

export default ReceiveSheet;
