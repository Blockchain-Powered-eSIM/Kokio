import { useWindowDimensions } from 'react-native';

export const COUNTRY_GRID_COLUMNS = 2;
export const COUNTRY_GRID_GAP = 16;
/** How much narrower a country's name is than its cell, so long names wrap before the edge. */
export const COUNTRY_LABEL_INSET = 8;
// The grids sit in a container 90% of the window wide.
const GRID_WIDTH_RATIO = 0.9;

/** Width of one cell in the country grids. Follows the window, so a resize or fold re-lays the grid. */
export function useCountryGridItemWidth(): number {
  const { width } = useWindowDimensions();
  return (width * GRID_WIDTH_RATIO - COUNTRY_GRID_GAP) / COUNTRY_GRID_COLUMNS;
}
