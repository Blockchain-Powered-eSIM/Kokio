import { searchByCodeOrName } from '../country-search';

const COUNTRIES = [
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'CI', name: "Côte d'Ivoire" },
  { code: 'CN', name: 'China' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'TD', name: 'Chad' },
  { code: 'UA', name: 'Ukraine' },
  { code: 'US', name: 'United States' },
];

const search = (text: string) => searchByCodeOrName(COUNTRIES, text).map((country) => country.name);

describe('searchByCodeOrName', () => {
  it.each(['UK', 'uk', 'uK', ' uk '])('puts United Kingdom before Ukraine for "%s"', (text) => {
    expect(search(text)).toEqual(['United Kingdom', 'Ukraine']);
  });

  it.each([
    ['U.K.', 'United Kingdom'],
    ['u.k', 'United Kingdom'],
    ['U.S.A.', 'United States'],
    ['GB', 'United Kingdom'],
    ['gbr', 'United Kingdom'],
    ['US', 'United States'],
    ['usa', 'United States'],
    ['America', 'United States'],
    ['UAE', 'United Arab Emirates'],
  ])('finds the country for "%s"', (text, name) => {
    expect(search(text)).toEqual([name]);
  });

  it('lists name matches in order after the code match', () => {
    expect(search('ch')).toEqual(['Switzerland', 'Chad', 'China']);
  });

  it('still finds countries by name, with or without accents', () => {
    expect(search('united')).toEqual(['United Arab Emirates', 'United Kingdom', 'United States']);
    expect(search('king')).toEqual(['United Kingdom']);
    expect(search('cote')).toEqual(["Côte d'Ivoire"]);
  });

  it('finds nothing for blank text or an unknown code', () => {
    expect(search('  ')).toEqual([]);
    expect(search('gbrx')).toEqual([]);
  });
});
