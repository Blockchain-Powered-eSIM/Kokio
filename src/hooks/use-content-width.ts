import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';

/**
 * Width of the page content: the window less any side safe-area insets, capped on tablets and unfolded phones.
 * iPhone Duo's outer screen keeps the camera and clock in a column on the right. Size layouts from this, not the window.
 */
export function useContentWidth(): number {
  const { width } = useWindowDimensions();
  const { left, right } = useSafeAreaInsets();
  return Math.min(width - left - right, MAX_CONTENT_WIDTH);
}
