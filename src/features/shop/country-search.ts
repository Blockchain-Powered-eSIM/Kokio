import _lowerCase from "lodash/lowerCase";

import { COUNTRY_CODE_ALIASES } from "@/lib/constants/country-codes";

// Strips accents and punctuation. Lodash would split "uK" and "U.K." into "u k", so capitals and dots go first.
const normalize = (text: string): string => _lowerCase(text.toLowerCase().replaceAll(".", ""));

/** The country code the search text stands for, e.g. "uk" or "U.K." -> "GB". Text that is no known code comes back as typed, in capitals. */
export function searchedCountryCode(searchText: string): string {
  const code = normalize(searchText).toUpperCase();
  return COUNTRY_CODE_ALIASES[code] ?? code;
}

// 0 = name starts with the query, 1 = query appears inside the name, null = no match.
// Two-letter queries only match the start of a name.
const nameRank = (name: string, query: string): number | null => {
  const value = normalize(name);
  if (value.startsWith(query)) return 0;
  if (query.length > 2 && value.includes(query)) return 1;
  return null;
};

// "U.K." can only mean a code, never the start of a name like Ukraine.
const DOTTED_ABBREVIATION = /^[a-z](\.[a-z])+\.?$/i;

/** Countries or regions matching the search text: the one with that code first, then matches by name. */
export function searchByCodeOrName<T extends { code: string; name: string }>(items: T[], searchText: string): T[] {
  const query = normalize(searchText);
  if (!query) return [];
  const code = searchedCountryCode(searchText);
  if (DOTTED_ABBREVIATION.test(searchText.trim())) return items.filter((item) => item.code === code);
  return items
    .flatMap((item) => {
      const rank = item.code === code ? -1 : nameRank(item.name, query);
      return rank === null ? [] : [{ item, rank }];
    })
    .sort((a, b) => a.rank - b.rank || a.item.name.localeCompare(b.item.name))
    .map(({ item }) => item);
}
