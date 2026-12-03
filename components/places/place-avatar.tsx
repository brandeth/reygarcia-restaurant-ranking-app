import type { Place } from "@/lib/places/types";

/**
 * Cuisine-tinted initial (brand kit: no bundled logos). Decorative: the name
 * and cuisine always sit next to it as text.
 */
export function PlaceAvatar({
  place,
  size = "md",
}: {
  place: Pick<Place, "name" | "cuisineGroup">;
  size?: "md" | "lg";
}) {
  const initial = place.name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: `var(--cuisine-${place.cuisineGroup})` }}
      className={`grid shrink-0 place-items-center font-display font-semibold text-text-primary ${
        size === "lg" ? "size-16 rounded-lg text-2xl" : "size-10 rounded-md text-lg"
      }`}
    >
      {initial}
    </span>
  );
}
