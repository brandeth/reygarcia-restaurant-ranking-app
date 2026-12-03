import type { Place, PlaceStatus, PriceLevel } from "./types";

// Pure and free of path aliases, so `npm test` can run it directly in Node.

export type PlaceFilters = {
  query: string;
  status: PlaceStatus | null;
  cuisines: string[];
  prices: PriceLevel[];
  tags: string[];
};

export const NO_FILTERS: PlaceFilters = { query: "", status: null, cuisines: [], prices: [], tags: [] };

/** How many choices are on, not counting the search box. */
export function activeFilterCount(f: PlaceFilters): number {
  return (f.status ? 1 : 0) + f.cuisines.length + f.prices.length + f.tags.length;
}

export function isFiltering(f: PlaceFilters): boolean {
  return f.query.trim() !== "" || activeFilterCount(f) > 0;
}

/** "Sông Quê Café" → "song que cafe", "St. JOHN" → "st john", "Xi'an" → "xian". */
export function searchable(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/đ/g, "d") // has no accent to strip
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Every kind of filter has to match. Within one kind, cuisines and prices are
 * alternatives (Thai or Indian), while tags narrow (date night and walk-in).
 * The search looks at what a row shows: name, cuisine, speciality and area.
 */
export function filterPlaces(places: Place[], f: PlaceFilters): Place[] {
  if (!isFiltering(f)) return places;
  const words = searchable(f.query).split(" ").filter(Boolean);
  return places.filter((p) => {
    if (f.status && p.status !== f.status) return false;
    if (f.cuisines.length > 0 && !f.cuisines.includes(p.cuisine)) return false;
    if (f.prices.length > 0 && (p.priceLevel === null || !f.prices.includes(p.priceLevel))) return false;
    if (!f.tags.every((tag) => p.tags.includes(tag))) return false;
    if (words.length === 0) return true;
    const text = searchable(`${p.name} ${p.cuisine} ${p.specialty} ${p.area}`);
    return words.every((word) => text.includes(word));
  });
}

/** Distinct values, most used first: the likeliest choices lead. */
export function mostUsed(values: string[]): string[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b))
    .map(([value]) => value);
}
