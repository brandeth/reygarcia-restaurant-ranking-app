import type { Comparison, Place } from "./types";
import type { PlaceInput } from "./validation";

/*
 * Guest mode's version of what the database does for signed-in maps: the same
 * rules (ranks stay 1..n with no gaps, a place leaves the ranking before it
 * becomes want-to-try), as pure functions over a plain object. Free of path
 * aliases and value imports, so `npm test` can run it directly in Node.
 */

export type GuestData = {
  places: Place[];
  comparisons: Comparison[];
  /** True once the guest has changed anything. */
  edited: boolean;
};

function changed(data: GuestData, places: Place[], comparisons = data.comparisons): GuestData {
  return { places, comparisons, edited: true };
}

/** Takes a place out of the ranking and closes the gap it leaves. */
export function unrank(data: GuestData, id: string): GuestData {
  const rank = data.places.find((p) => p.id === id)?.rank ?? null;
  if (rank === null) return data;
  return changed(
    data,
    data.places.map((p) =>
      p.id === id ? { ...p, rank: null } : p.rank !== null && p.rank > rank ? { ...p, rank: p.rank - 1 } : p,
    ),
  );
}

/**
 * Puts a been place at `rank` (1-based), moving the others down, and records
 * the comparisons that decided it. Re-ranking first leaves the old spot.
 */
export function placeAt(data: GuestData, id: string, rank: number, comparisons: Comparison[]): GuestData {
  const without = unrank(data, id);
  const place = without.places.find((p) => p.id === id);
  if (!place || place.status !== "been") return data;
  const count = without.places.filter((p) => p.rank !== null).length;
  const at = Math.min(Math.max(1, Math.round(rank)), count + 1);
  return changed(
    without,
    without.places.map((p) =>
      p.id === id ? { ...p, rank: at } : p.rank !== null && p.rank >= at ? { ...p, rank: p.rank + 1 } : p,
    ),
    [...without.comparisons, ...comparisons],
  );
}

/** "I've been": want → been, with one visit today. */
export function markBeen(data: GuestData, id: string, today: string): GuestData {
  return changed(
    data,
    data.places.map((p) =>
      p.id === id && p.status === "want" ? { ...p, status: "been", visits: 1, visitedOn: today } : p,
    ),
  );
}

/** been → want: leaves the ranking first, and the visits no longer apply. */
export function moveToWant(data: GuestData, id: string): GuestData {
  const without = unrank(data, id);
  return changed(
    without,
    without.places.map((p) => (p.id === id ? { ...p, status: "want", visits: 0, visitedOn: null } : p)),
  );
}

/** Deletes a place, closes its rank gap and drops its comparisons. */
export function removePlace(data: GuestData, id: string): GuestData {
  const without = unrank(data, id);
  return changed(
    without,
    without.places.filter((p) => p.id !== id),
    without.comparisons.filter((c) => c.aId !== id && c.bId !== id),
  );
}

/**
 * Adds a place (when `id` is new) or updates one from the validated form.
 * Saving a ranked place as want-to-try takes it out of the ranking.
 */
export function savePlace(data: GuestData, id: string, input: PlaceInput, today: string): GuestData {
  const fields = {
    name: input.name,
    status: input.status,
    cuisine: input.cuisine,
    cuisineGroup: input.cuisine_group,
    specialty: input.specialty,
    area: input.area,
    address: input.address,
    lat: input.lat,
    lng: input.lng,
    priceLevel: input.price_level,
    tags: input.tags,
    note: input.note,
    website: input.website,
    visitedOn: input.visited_on,
    visits: input.visits,
  };

  if (!data.places.some((p) => p.id === id)) {
    const place: Place = { ...fields, id, rank: null, photo: null, dateAdded: today };
    return changed(data, [...data.places, place]);
  }

  const base = input.status === "want" ? unrank(data, id) : data;
  return changed(
    base,
    base.places.map((p) => (p.id === id ? { ...p, ...fields } : p)),
  );
}

/** Ranked places, #1 first. */
export function rankedPlaces(places: Place[]): Place[] {
  return places.filter((p) => p.rank !== null).sort((a, b) => a.rank! - b.rank!);
}
