import { useWindowDimensions } from 'react-native';

export const COUNTRY_GRID_GAP = 16;
/** How much narrower a country's name is than its cell, so long names wrap before the edge. */
export const COUNTRY_LABEL_INSET = 8;
// The grids sit in a container 90% of the window wide.
const GRID_WIDTH_RATIO = 0.9;
// Cells grow past this before another column is added: phones keep 2, a Fold's inner screen gets 3, an iPad 4 to 6.
const TARGET_CELL_WIDTH = 160;
const MIN_COLUMNS = 2;

/** Column count and cell width of the country grids for a window this wide. */
export function countryGridLayout(windowWidth: number): { columns: number; itemWidth: number } {
  const gridWidth = windowWidth * GRID_WIDTH_RATIO;
  const columns = Math.max(MIN_COLUMNS, Math.floor((gridWidth + COUNTRY_GRID_GAP) / (TARGET_CELL_WIDTH + COUNTRY_GRID_GAP)));
  return { columns, itemWidth: (gridWidth - COUNTRY_GRID_GAP * (columns - 1)) / columns };
}

/** Country grid layout that follows the window, so a resize, rotation or fold re-lays the grid. */
export function useCountryGrid(): { columns: number; itemWidth: number } {
  return countryGridLayout(useWindowDimensions().width);
}
