import { COUNTRY_GRID_GAP, countryGridLayout } from '../hooks/use-country-grid';
import { MAX_CONTENT_WIDTH } from '@/lib/constants/layout';

describe('countryGridLayout', () => {
  it.each([
    [280, 2], // flip phone cover screen
    [375, 2], // small phone
    [430, 2], // large phone
    [MAX_CONTENT_WIDTH, 3], // tablets and unfolded phones, whose content is capped
  ])('gives %d-wide content %d columns', (width, columns) => {
    expect(countryGridLayout(width).columns).toBe(columns);
  });

  it('keeps the phone cell width it had with a fixed 2 columns', () => {
    expect(countryGridLayout(393).itemWidth).toBeCloseTo((393 * 0.9 - COUNTRY_GRID_GAP) / 2);
  });

  it('fills the grid width exactly', () => {
    const { columns, itemWidth } = countryGridLayout(MAX_CONTENT_WIDTH);
    expect(columns * itemWidth + (columns - 1) * COUNTRY_GRID_GAP).toBeCloseTo(MAX_CONTENT_WIDTH * 0.9);
  });
});
