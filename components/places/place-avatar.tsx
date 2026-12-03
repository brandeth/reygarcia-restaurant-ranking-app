import type { Place } from "@/lib/places/types";

/**
 * Cuisine-tinted initial (brand kit: no bundled logos). Decorative: the name
 * and cuisine always sit next to it as text.
 */
export function PlaceAvatar({ place }: { place: Pick<Place, "name" | "cuisineGroup"> }) {
  const initial = place.name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: `var(--cuisine-${place.cuisineGroup})` }}
      className="grid size-10 shrink-0 place-items-center rounded-md font-display text-lg font-semibold text-text-primary"
    >
      {initial}
    </span>
  );
}
