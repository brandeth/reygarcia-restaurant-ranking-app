import { PRICE_OPTIONS } from "./options";
import type { Place } from "./types";

export type SortKey = "rank" | "recent" | "cuisine" | "price" | "area";

export type PlaceGroup = {
  key: string;
  /** Null for a single, unlabelled list. */
  label: string | null;
  places: Place[];
  /** True when the order itself is the ranking (rendered as an <ol>). */
  ordered?: boolean;
};

export const RANKED_SORTS: { value: SortKey; label: string }[] = [
  { value: "rank", label: "Your ranking" },
  { value: "recent", label: "Recently added" },
  { value: "cuisine", label: "Cuisine" },
  { value: "price", label: "Price" },
  { value: "area", label: "Neighbourhood" },
];

/** Want-to-try places have no rank to sort by. */
export const WANT_SORTS = RANKED_SORTS.filter((s) => s.value !== "rank");

function byName(a: Place, b: Place) {
  return a.name.localeCompare(b.name);
}

/** Ranked places first, in order; then everything else by name. */
function byRank(a: Place, b: Place) {
  return (a.rank ?? Infinity) === (b.rank ?? Infinity)
    ? byName(a, b)
    : (a.rank ?? Infinity) - (b.rank ?? Infinity);
}

function groupBy(
  places: Place[],
  labelOf: (place: Place) => string,
  compareLabels: (a: string, b: string) => number,
  missingLabel: string,
): PlaceGroup[] {
  const groups = new Map<string, Place[]>();
  for (const place of places) {
    const label = labelOf(place) || missingLabel;
    groups.set(label, [...(groups.get(label) ?? []), place]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      // Places missing this detail always go last.
      if (a === missingLabel) return 1;
      if (b === missingLabel) return -1;
      return compareLabels(a, b);
    })
    .map(([label, members]) => ({ key: label, label, places: members.sort(byRank) }));
}

function priceGroupLabel(place: Place) {
  const option = PRICE_OPTIONS.find((p) => p.value === place.priceLevel);
  return option ? `${option.symbols} ${option.label}` : "";
}

/** Arranges places for the rail. Never mutates the input. */
export function arrangePlaces(places: Place[], sort: SortKey): PlaceGroup[] {
  if (places.length === 0) return [];
  const alphabetical = (a: string, b: string) => a.localeCompare(b);

  switch (sort) {
    case "rank": {
      const ranked = places.filter((p) => p.rank !== null).sort(byRank);
      const unplaced = places.filter((p) => p.rank === null).sort(byName);
      return [
        { key: "ranked", label: null, places: ranked, ordered: true },
        { key: "unplaced", label: "Been, not ranked yet", places: unplaced },
      ].filter((g) => g.places.length > 0);
    }
    case "recent":
      return [
        {
          key: "recent",
          label: null,
          places: [...places].sort(
            (a, b) => b.dateAdded.localeCompare(a.dateAdded) || byName(a, b),
          ),
        },
      ];
    case "cuisine":
      return groupBy(places, (p) => p.cuisine, alphabetical, "Other");
    case "area":
      return groupBy(places, (p) => p.area, alphabetical, "No neighbourhood");
    case "price": {
      // "£ …" < "££ …": more symbols means pricier.
      const level = (label: string) => label.split(" ")[0].length;
      return groupBy(places, priceGroupLabel, (a, b) => level(a) - level(b), "Price unknown");
    }
  }
}
