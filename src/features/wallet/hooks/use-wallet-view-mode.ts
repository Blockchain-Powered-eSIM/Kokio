import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { logger } from '@/lib/logger';
import { WALLET_VIEW_MODE_KEY } from '@/lib/storage/keys';

/** Basic shows the wallet card, Send / Receive / Deposit, the stablecoin shortcut and Transactions; advanced adds the rest. */
export type WalletViewMode = 'basic' | 'advanced';

type WalletViewState = {
  mode: WalletViewMode;
  isMenuOpen: boolean;
  loaded: boolean;
  setMode: (mode: WalletViewMode) => void;
  openMenu: () => void;
  closeMenu: () => void;
};

// Shared so the header button (in the Wallet stack layout) and the page can both read and change it.
const useWalletViewStore = create<WalletViewState>((set) => ({
  mode: 'basic',
  isMenuOpen: false,
  loaded: false,
  setMode: (mode) => {
    set({ mode, isMenuOpen: false });
    AsyncStorage.setItem(WALLET_VIEW_MODE_KEY, mode).catch((error) => logger.error('WALLET_VIEW_MODE_SAVE_FAILED', { error }));
  },
  openMenu: () => set({ isMenuOpen: true }),
  closeMenu: () => set({ isMenuOpen: false }),
}));

/** The saved wallet view mode (basic until the user turns on advanced) and the 3-dots menu state. */
export function useWalletViewMode(): Omit<WalletViewState, 'loaded'> {
  const state = useWalletViewStore();
  const { loaded } = state;

  useEffect(() => {
    if (loaded) return;
    useWalletViewStore.setState({ loaded: true });
    AsyncStorage.getItem(WALLET_VIEW_MODE_KEY)
      .then((saved) => {
        if (saved === 'advanced') useWalletViewStore.setState({ mode: 'advanced' });
      })
      .catch((error) => logger.error('WALLET_VIEW_MODE_LOAD_FAILED', { error }));
  }, [loaded]);

  return state;
}
