import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';

/** Where the page content sits across the window: its left edge and width. */
export interface ContentFrame {
  left: number;
  width: number;
}

/**
 * Centred on the window, capped at MAX_CONTENT_WIDTH, and kept out of the side safe areas
 * (iPhone Duo keeps its camera and clock in a column on the right). On a screen too narrow to centre,
 * the content fills the safe area instead.
 */
export function contentFrame(windowWidth: number, insets: { left: number; right: number }): ContentFrame {
  const width = Math.min(windowWidth - insets.left - insets.right, MAX_CONTENT_WIDTH);
  const centred = (windowWidth - width) / 2;
  const left = Math.min(Math.max(centred, insets.left), windowWidth - insets.right - width);
  return { left, width };
}

/** The page content's frame for the current window. Size and place layouts from this, not the window. */
export function useContentFrame(): ContentFrame {
  return contentFrame(useWindowDimensions().width, useSafeAreaInsets());
}

/** Width of the page content. */
export function useContentWidth(): number {
  return useContentFrame().width;
}
