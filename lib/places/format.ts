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

/** "2026-03-07" → "7 Mar 2026". UTC, so it can't slip a day by timezone. */
export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** A short name for a link: "https://www.brat.com/menu" → "brat.com". */
export function websiteLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
