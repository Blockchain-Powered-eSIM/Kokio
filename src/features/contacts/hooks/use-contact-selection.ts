import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from 'expo-router';

/** The contacts picked in the list. Android's back button clears them before it leaves the screen. */
export function useContactSelection() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const isSelecting = selectedIds.length > 0;

  const toggle = (id: string) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  const clear = () => setSelectedIds([]);

  useFocusEffect(
    useCallback(() => {
      if (!isSelecting) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        setSelectedIds([]);
        return true;
      });
      return () => subscription.remove();
    }, [isSelecting]),
  );

  return { selectedIds, isSelecting, toggle, clear };
}
