import { useWindowDimensions } from 'react-native';

import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';

/** Width of the page content: the window width, capped on tablets and unfolded phones. Size layouts from this, not the window. */
export function useContentWidth(): number {
  return Math.min(useWindowDimensions().width, MAX_CONTENT_WIDTH);
}
