import { StyleSheet, View, Modal } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { useThemedStyles } from "@/hooks/use-themed-styles";
import { useColors } from "@/hooks/use-colors";
import type { Palette } from "@/theme/colors";
import { PulsingIconBadge } from './pulsing-icon-badge';

const createStyles = (colors: Palette) => StyleSheet.create({
  permissionModalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  permissionCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    backgroundColor: colors.popover,
  },
  permissionButton: {
    marginTop: 22,
  },
  notNowButton: {
    marginTop: 12,
  },
});

export function CameraPermissionPopup({
  permanentlyDenied,
  onRequest,
  onOpenSettings,
  onCancel,
}: {
  permanentlyDenied: boolean;
  onRequest: () => void;
  onOpenSettings: () => void;
  onCancel: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const colors = useColors();

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onCancel}>
      <View style={styles.permissionModalOverlay}>
        <View style={styles.permissionCard}>
          <PulsingIconBadge iconName={permanentlyDenied ? 'camera-outline' : 'camera'} color={colors.primary} />
          <ThemedText lightColor={colors.text} bold variant="xl" style={{ textAlign: 'center', marginTop: 18 }}>
            {permanentlyDenied ? 'Camera access is off' : 'Scan a QR code'}
          </ThemedText>
          <ThemedText lightColor={colors.text} darkColor={colors.mutedForeground} style={{ textAlign: 'center', marginTop: 8, lineHeight: 20 }}>
            {permanentlyDenied
              ? 'Camera access was turned off for Kokio. Enable it in Settings to scan a QR code.'
              : 'Scanning a QR code needs camera access. "Only This Time" is recommended, so access lasts for this scan only.'}
          </ThemedText>
          <Button
            icon={permanentlyDenied ? 'settings-outline' : 'camera-outline'}
            onPress={permanentlyDenied ? onOpenSettings : onRequest}
            style={styles.permissionButton}
          >
            {permanentlyDenied ? 'Open Settings' : 'Allow Camera Access'}
          </Button>
          <Button variant="outlined" onPress={onCancel} style={styles.notNowButton}>Not now</Button>
        </View>
      </View>
    </Modal>
  );
}
