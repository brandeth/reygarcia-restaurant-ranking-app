import { CUISINE_GROUPS } from "./options";
import type { CuisineGroup, PlaceStatus, PriceLevel } from "./types";

/** Writable place fields, in database column names. */
export type PlaceInput = {
  name: string;
  status: PlaceStatus;
  cuisine: string;
  cuisine_group: CuisineGroup;
  specialty: string;
  area: string;
  address: string;
  lat: number | null;
  lng: number | null;
  price_level: PriceLevel | null;
  tags: string[];
  note: string;
  website: string | null;
  visited_on: string | null;
  visits: number;
};

export type PlaceField =
  | "name" | "status" | "cuisine" | "cuisineGroup" | "specialty" | "area" | "address"
  | "location" | "priceLevel" | "tags" | "note" | "website" | "visitedOn" | "visits" | "photo";

export type PlaceFieldErrors = Partial<Record<PlaceField, string>>;

const GROUPS = new Set(CUISINE_GROUPS.map((g) => g.value));
const MAX_TAGS = 10;

function text(formData: FormData, key: string) {
  return String(formData.get(key) ?? "").trim();
}

function tooLong(value: string, max: number, label: string) {
  return value.length > max ? `${label} can be at most ${max} characters.` : undefined;
}

/** "Date night, wood fire" → ["date-night", "wood-fire"] (deduped, capped). */
export function parseTags(raw: string): string[] {
  const tags = raw
    .split(",")
    .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""))
    .filter(Boolean);
  return [...new Set(tags)];
}

function parseWebsite(raw: string): { value: string | null; error?: string } {
  if (!raw) return { value: null };
  const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (!url.hostname.includes(".")) throw new Error("no TLD");
    // URL() adds a trailing "/" to bare domains; keep "https://brat.co.uk" tidy.
    const value = url.toString();
    const bare = url.pathname === "/" && !url.search && !url.hash;
    return { value: bare ? value.slice(0, -1) : value };
  } catch {
    return { value: null, error: "Enter a web address like restaurant.co.uk." };
  }
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/** Validates the place form. Errors are plain-language and keyed by field. */
export function parsePlaceForm(formData: FormData): {
  data?: PlaceInput;
  fieldErrors?: PlaceFieldErrors;
} {
  const errors: PlaceFieldErrors = {};

  const name = text(formData, "name");
  if (!name) errors.name = "Give the place a name.";
  else errors.name = tooLong(name, 120, "The name");

  const statusRaw = text(formData, "status");
  const status: PlaceStatus | null =
    statusRaw === "been" || statusRaw === "want" ? statusRaw : null;
  if (!status) errors.status = "Choose whether you've been or want to try it.";

  const cuisine = text(formData, "cuisine") || "Other";
  errors.cuisine = tooLong(cuisine, 60, "Cuisine");

  const groupRaw = text(formData, "cuisineGroup") || "other";
  const cuisineGroup = GROUPS.has(groupRaw as CuisineGroup) ? (groupRaw as CuisineGroup) : null;
  if (!cuisineGroup) errors.cuisineGroup = "Choose a cuisine family from the list.";

  const specialty = text(formData, "specialty");
  errors.specialty = tooLong(specialty, 80, "Known for");
  const area = text(formData, "area");
  errors.area = tooLong(area, 80, "Neighbourhood");
  const address = text(formData, "address");
  errors.address = tooLong(address, 300, "Address");

  const latRaw = text(formData, "lat");
  const lngRaw = text(formData, "lng");
  let lat: number | null = null;
  let lng: number | null = null;
  if (latRaw || lngRaw) {
    lat = Number(latRaw);
    lng = Number(lngRaw);
    if (
      !latRaw || !lngRaw || !Number.isFinite(lat) || !Number.isFinite(lng) ||
      Math.abs(lat) > 90 || Math.abs(lng) > 180
    ) {
      errors.location = "That location isn't valid. Pick it on the map again.";
      lat = lng = null;
    }
  }

  const priceRaw = text(formData, "priceLevel");
  let priceLevel: PriceLevel | null = null;
  if (priceRaw) {
    const n = Number(priceRaw);
    if ([1, 2, 3, 4].includes(n)) priceLevel = n as PriceLevel;
    else errors.priceLevel = "Choose a price from the list.";
  }

  const tags = parseTags(text(formData, "tags"));
  if (tags.length > MAX_TAGS) errors.tags = `Use at most ${MAX_TAGS} tags.`;
  else if (tags.some((t) => t.length > 30)) errors.tags = "Keep each tag under 30 characters.";

  const note = text(formData, "note");
  errors.note = tooLong(note, 4000, "The note");

  const website = parseWebsite(text(formData, "website"));
  if (website.error) errors.website = website.error;

  // Visit details only apply to places you've been.
  let visitedOn: string | null = null;
  let visits = 0;
  if (status === "been") {
    const visitedRaw = text(formData, "visitedOn");
    if (visitedRaw) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(visitedRaw) || Number.isNaN(Date.parse(visitedRaw))) {
        errors.visitedOn = "Enter a valid date.";
      } else if (visitedRaw > todayIso()) {
        errors.visitedOn = "The visit date can't be in the future.";
      } else {
        visitedOn = visitedRaw;
      }
    }
    const visitsRaw = text(formData, "visits");
    visits = visitsRaw ? Number(visitsRaw) : 1;
    if (!Number.isInteger(visits) || visits < 1 || visits > 999) {
      errors.visits = "Enter a whole number from 1 to 999.";
    }
  }

  const fieldErrors = Object.fromEntries(
    Object.entries(errors).filter(([, v]) => v),
  ) as PlaceFieldErrors;
  if (Object.keys(fieldErrors).length > 0 || !status || !cuisineGroup) {
    return { fieldErrors };
  }

  return {
    data: {
      name,
      status,
      cuisine,
      cuisine_group: cuisineGroup,
      specialty,
      area,
      address,
      lat,
      lng,
      price_level: priceLevel,
      tags,
      note,
      website: website.value,
      visited_on: visitedOn,
      visits,
    },
  };
}
