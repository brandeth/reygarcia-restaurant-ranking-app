import "server-only";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { photoUrl } from "./photos";
import {
  hasLocation,
  type CuisineGroup,
  type LatLng,
  type Place,
  type PlaceStatus,
  type PriceLevel,
} from "./types";

/** A row of tastemap.places (see supabase/migrations). */
type PlaceRow = {
  id: string;
  user_id: string;
  name: string;
  cuisine: string;
  cuisine_group: CuisineGroup;
  specialty: string;
  area: string;
  address: string;
  lat: number | null;
  lng: number | null;
  price_level: PriceLevel | null;
  status: PlaceStatus;
  rank: number | null;
  visits: number;
  tags: string[];
  note: string;
  photo_path: string | null;
  website: string | null;
  visited_on: string | null;
  created_at: string;
  updated_at: string;
};

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PLACE_COLUMNS =
  "id, user_id, name, cuisine, cuisine_group, specialty, area, address, lat, lng, " +
  "price_level, status, rank, visits, tags, note, photo_path, website, visited_on, " +
  "created_at, updated_at";

function toPlace(row: PlaceRow): Place {
  return {
    id: row.id,
    name: row.name,
    cuisine: row.cuisine,
    cuisineGroup: row.cuisine_group,
    specialty: row.specialty,
    area: row.area,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    priceLevel: row.price_level,
    status: row.status,
    rank: row.rank,
    visits: row.visits,
    tags: row.tags,
    note: row.note,
    photo: row.photo_path && photoUrl(row.photo_path),
    website: row.website,
    visitedOn: row.visited_on,
    dateAdded: row.created_at.slice(0, 10),
  };
}

/**
 * Where the location picker opens: the middle of the user's pinned places,
 * or the given fallback (the sample city) when they have none.
 */
export function centerOf(places: Place[], fallback: LatLng): LatLng {
  const located = places.filter(hasLocation);
  if (located.length === 0) return fallback;
  const lat = located.reduce((sum, p) => sum + p.lat, 0) / located.length;
  const lng = located.reduce((sum, p) => sum + p.lng, 0) / located.length;
  return { lat, lng };
}

/** One of the signed-in user's places, or null if it doesn't exist / isn't theirs. */
export async function getMyPlace(id: string): Promise<Place | null> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("places")
    .select(PLACE_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .returns<PlaceRow[]>()
    .maybeSingle();

  if (error) throw new Error(`Couldn't load that place: ${error.message}`);
  return data ? toPlace(data) : null;
}

/**
 * The signed-in user's places: ranked first (by rank), then the rest by
 * newest. RLS limits rows to the owner; the explicit filter keeps intent clear.
 */
export async function getMyPlaces(): Promise<Place[]> {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("places")
    .select(PLACE_COLUMNS)
    .eq("user_id", user.id)
    .order("rank", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .returns<PlaceRow[]>();

  if (error) throw new Error(`Couldn't load your places: ${error.message}`);
  return data.map(toPlace);
}
