import { useContentWidth } from '@/hooks/use-content-width';

export const COUNTRY_GRID_GAP = 16;
/** How much narrower a country's name is than its cell, so long names wrap before the edge. */
export const COUNTRY_LABEL_INSET = 8;
// The grids sit in a container 90% of the content wide.
const GRID_WIDTH_RATIO = 0.9;
// Cells grow past this before another column is added: phones keep 2, tablets and unfolded phones get 3.
const TARGET_CELL_WIDTH = 160;
const MIN_COLUMNS = 2;

/** Column count and cell width of the country grids for content this wide. */
export function countryGridLayout(contentWidth: number): { columns: number; itemWidth: number } {
  const gridWidth = contentWidth * GRID_WIDTH_RATIO;
  const columns = Math.max(MIN_COLUMNS, Math.floor((gridWidth + COUNTRY_GRID_GAP) / (TARGET_CELL_WIDTH + COUNTRY_GRID_GAP)));
  return { columns, itemWidth: (gridWidth - COUNTRY_GRID_GAP * (columns - 1)) / columns };
}

/** Country grid layout that follows the content width, so a resize, rotation or fold re-lays the grid. */
export function useCountryGrid(): { columns: number; itemWidth: number } {
  return countryGridLayout(useContentWidth());
}
