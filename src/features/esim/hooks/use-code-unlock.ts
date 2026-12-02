import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { confirmUser } from '@/lib/auth/confirm-user';

/** Whether this screen may show activation codes. Locks again when the screen loses focus or the app goes to the background. */
export function useCodeUnlock() {
  const [isUnlocked, setIsUnlocked] = useState(false);

  useFocusEffect(useCallback(() => () => setIsUnlocked(false), []));

  useEffect(() => {
    // 'background' only: iOS turns 'inactive' while the Face ID prompt itself is up.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background') setIsUnlocked(false);
    });
    return () => sub.remove();
  }, []);

  const unlock = useCallback(async () => {
    const confirmed = await confirmUser();
    if (confirmed) setIsUnlocked(true);
    return confirmed;
  }, []);

  return { isUnlocked, unlock };
}
