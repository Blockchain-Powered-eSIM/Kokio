import { COUNTRY_GRID_GAP, countryGridLayout } from '../hooks/use-country-grid';

describe('countryGridLayout', () => {
  it.each([
    [280, 2], // flip phone cover screen
    [375, 2], // small phone
    [430, 2], // large phone
    [673, 3], // Galaxy Z Fold inner screen
    [820, 4], // iPad portrait
    [1180, 6], // iPad landscape
  ])('gives a %d-wide window %d columns', (width, columns) => {
    expect(countryGridLayout(width).columns).toBe(columns);
  });

  it('keeps the phone cell width it had with a fixed 2 columns', () => {
    expect(countryGridLayout(393).itemWidth).toBeCloseTo((393 * 0.9 - COUNTRY_GRID_GAP) / 2);
  });

  it('fills the grid width exactly', () => {
    const { columns, itemWidth } = countryGridLayout(1180);
    expect(columns * itemWidth + (columns - 1) * COUNTRY_GRID_GAP).toBeCloseTo(1180 * 0.9);
  });
});
