import { create } from 'zustand';
import {
  saveTokens,
  loadTokens,
  clearTokens as persistClear,
  type TokenBundle,
} from './token-store';

// ─── Store shape ──────────────────────────────────────────────────────────────

type AuthStoreState = {
  tokens: TokenBundle | null;
  /**
   * True ONLY after a successful passkey ceremony this process lifetime
   * `loadPersistedTokens` intentionally does NOT set this flag.
   * The presence of a stored token bundle does not constitute an authenticated session.
   */
  isAuthenticated: boolean;
  setTokens: (bundle: TokenBundle) => Promise<void>;
  loadPersistedTokens: () => Promise<void>;
  clearTokens: () => Promise<void>;
};

// ─── Zustand store ────────────────────────────────────────────────────────────

export const useAuthStore = create<AuthStoreState>((set) => ({
  tokens: null,
  isAuthenticated: false,

  setTokens: async (bundle) => {
    await saveTokens(bundle);
    set({ tokens: bundle, isAuthenticated: true });
  },

  loadPersistedTokens: async () => {
    const bundle = await loadTokens();
    // isAuthenticated is deliberately NOT set, a bundle in storage does not constitute an authenticated session.
    set({ tokens: bundle });
  },

  clearTokens: async () => {
    await persistClear();
    set({ tokens: null, isAuthenticated: false });
  },
}));
