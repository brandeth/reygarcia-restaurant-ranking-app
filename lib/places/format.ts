import type { Place, PriceLevel } from "./types";

const PRICE_LABELS: Record<PriceLevel, string> = {
  1: "Cheap eats",
  2: "Mid",
  3: "Pricey",
  4: "Splurge",
};

/** "££" for display; null when unknown so callers never render "£null". */
export function priceSymbols(level: PriceLevel | null): string | null {
  return level ? "£".repeat(level) : null;
}

/** Text equivalent for assistive tech, e.g. "Mid, ££". */
export function priceLabel(level: PriceLevel | null): string | null {
  return level ? `${PRICE_LABELS[level]}, ${"£".repeat(level)}` : null;
}

/** Accessible name for a place's pin or row, e.g. "Brat, ranked #1, Basque, Shoreditch". */
export function placeAccessibleName(place: Place): string {
  const status =
    place.rank !== null
      ? `ranked #${place.rank}`
      : place.status === "been"
        ? "been, not ranked yet"
        : "want to try";
  // Skip empty optional parts so it never reads "…, Other, ".
  return [place.name, status, place.cuisine, place.area].filter(Boolean).join(", ");
}
