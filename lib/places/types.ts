/**
 * Core domain types. Shapes mirror data/sample-places.json so the guest
 * dataset, Supabase rows (mapped at the boundary) and the UI share one model.
 */

/** "been" with a null rank = visited but not placed in the ranking yet. */
export type PlaceStatus = "been" | "want";

export type CuisineGroup =
  | "british"
  | "spanish"
  | "italian"
  | "european"
  | "thai"
  | "indian"
  | "easian"
  | "mideast"
  | "african"
  | "seafood"
  | "other";

export type PriceLevel = 1 | 2 | 3 | 4;

export type Place = {
  id: string;
  name: string;
  /** Single filterable cuisine label, e.g. "Basque". */
  cuisine: string;
  /** Drives the avatar tint. */
  cuisineGroup: CuisineGroup;
  /** Editorial detail, e.g. "Wood-fire grill". */
  specialty: string;
  area: string;
  address: string;
  /** Null when no location is set yet; such places can't be shown on the map. */
  lat: number | null;
  lng: number | null;
  priceLevel: PriceLevel | null;
  status: PlaceStatus;
  /** 1-based position; null for want-to-try and for unplaced "been" places. */
  rank: number | null;
  visits: number;
  tags: string[];
  note: string;
  /** URL of the photo (signed-in only); add "-thumb" for the small square. */
  photo: string | null;
  website: string | null;
  /** ISO date of the (latest) visit, for been places. */
  visitedOn: string | null;
  /** ISO date (YYYY-MM-DD). */
  dateAdded: string;
};

/** "a" = aId won, "b" = bId won, "tie" = too close to call. */
export type ComparisonResult = "a" | "b" | "tie";

export type Comparison = {
  aId: string;
  bId: string;
  result: ComparisonResult;
  /** ISO date (YYYY-MM-DD). */
  date: string;
};

export type LatLng = { lat: number; lng: number };

export type LocatedPlace = Place & LatLng;

export function hasLocation(place: Place): place is LocatedPlace {
  return place.lat !== null && place.lng !== null;
}

export type DatasetMeta = {
  city: string;
  center: LatLng;
  defaultZoom: number;
  priceLevels: Record<`${PriceLevel}`, string>;
  cuisineGroups: CuisineGroup[];
};

export type PlacesDataset = {
  meta: DatasetMeta;
  places: Place[];
  comparisons: Comparison[];
};
