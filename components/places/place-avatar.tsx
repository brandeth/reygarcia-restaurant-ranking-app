import Image from "next/image";

import type { Place } from "@/lib/places/types";

/**
 * The place's photo if it has one, otherwise a cuisine-tinted initial (brand
 * kit: no bundled logos). Decorative: the name and cuisine always sit next to
 * it as text. The initial stays underneath, so a photo that can't load (empty
 * alt = nothing drawn) falls back to it by itself.
 */
export function PlaceAvatar({
  place,
  size = "md",
}: {
  place: Pick<Place, "name" | "cuisineGroup" | "photo">;
  size?: "md" | "lg";
}) {
  const initial = place.name.match(/[\p{L}\p{N}]/u)?.[0]?.toUpperCase() ?? "?";
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: `var(--cuisine-${place.cuisineGroup})` }}
      className={`relative grid shrink-0 place-items-center overflow-hidden font-display font-semibold text-text-primary ${
        size === "lg" ? "size-16 rounded-lg text-2xl" : "size-10 rounded-md text-lg"
      }`}
    >
      {initial}
      {place.photo && (
        <Image
          src={`${place.photo}-thumb`}
          alt=""
          width={64}
          height={64}
          unoptimized
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}
