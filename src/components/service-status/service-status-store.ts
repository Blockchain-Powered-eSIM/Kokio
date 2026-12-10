import { create } from 'zustand';

/** Where the visible badge sits on screen, in window coordinates. */
export type BadgeAnchor = { x: number; y: number; size: number };

type ServiceStatusState = {
  isOpen: boolean;
  /** How long the pill stays open before it closes itself. */
  closeAfterMs: number;
  anchor: BadgeAnchor | null;
  open: (closeAfterMs: number) => void;
  close: () => void;
  setAnchor: (anchor: BadgeAnchor) => void;
};

// Shared so the badge in any header can open the one pill drawn in the root layout,
// and the pill can open from exactly where that badge is.
export const useServiceStatusStore = create<ServiceStatusState>((set) => ({
  isOpen: false,
  closeAfterMs: 0,
  anchor: null,
  open: (closeAfterMs) => set({ isOpen: true, closeAfterMs }),
  close: () => set({ isOpen: false }),
  setAnchor: (anchor) => set({ anchor }),
}));
