import { useWindowDimensions } from 'react-native';

// Below this, a pinned footer plus a header leave no room for the page (flip phone cover screens).
// The shortest phone we support, the iPhone SE, is 667 tall.
const SHORT_WINDOW_HEIGHT = 600;

/** True when the window is too short to pin actions below the page; put them at the end of the scroll instead. */
export function useIsShortWindow(): boolean {
  return useWindowDimensions().height < SHORT_WINDOW_HEIGHT;
}
