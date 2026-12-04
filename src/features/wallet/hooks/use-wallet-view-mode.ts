import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { logger } from '@/lib/logger';
import { WALLET_BALANCE_HIDDEN_KEY, WALLET_VIEW_MODE_KEY } from '@/lib/storage/keys';

/** Basic shows the wallet card, Send / Receive / Deposit, the stablecoin shortcut and Transactions; advanced adds the rest. */
export type WalletViewMode = 'basic' | 'advanced';

type WalletViewState = {
  mode: WalletViewMode;
  balanceHidden: boolean;
  isMenuOpen: boolean;
  loaded: boolean;
  setMode: (mode: WalletViewMode) => void;
  toggleBalanceHidden: () => void;
  openMenu: () => void;
  closeMenu: () => void;
};

function save(key: string, value: string) {
  AsyncStorage.setItem(key, value).catch((error) => logger.error('WALLET_VIEW_SAVE_FAILED', { key, error }));
}

// Shared so the header button (in the Wallet stack layout) and the page can both read and change it.
const useWalletViewStore = create<WalletViewState>((set, get) => ({
  mode: 'basic',
  balanceHidden: false,
  isMenuOpen: false,
  loaded: false,
  setMode: (mode) => {
    set({ mode, isMenuOpen: false });
    save(WALLET_VIEW_MODE_KEY, mode);
  },
  toggleBalanceHidden: () => {
    const balanceHidden = !get().balanceHidden;
    set({ balanceHidden });
    save(WALLET_BALANCE_HIDDEN_KEY, String(balanceHidden));
  },
  openMenu: () => set({ isMenuOpen: true }),
  closeMenu: () => set({ isMenuOpen: false }),
}));

/** The saved wallet view choices (basic mode and a visible balance until changed) and the 3-dots menu state. */
export function useWalletViewMode(): Omit<WalletViewState, 'loaded'> {
  const state = useWalletViewStore();
  const { loaded } = state;

  useEffect(() => {
    if (loaded) return;
    useWalletViewStore.setState({ loaded: true });
    AsyncStorage.multiGet([WALLET_VIEW_MODE_KEY, WALLET_BALANCE_HIDDEN_KEY])
      .then(([[, mode], [, hidden]]) => {
        useWalletViewStore.setState({
          ...(mode === 'advanced' && { mode: 'advanced' }),
          ...(hidden === 'true' && { balanceHidden: true }),
        });
      })
      .catch((error) => logger.error('WALLET_VIEW_LOAD_FAILED', { error }));
  }, [loaded]);

  return state;
}
