"use client";

import Link from "next/link";

import { BeenButton } from "@/components/places/been-button";
import { usePlaceActions } from "@/components/places/place-actions";
import { RemoveFromRanking } from "@/components/ranking/remove-from-ranking";
import type { Place } from "@/lib/places/types";

// Leaflet styles links inside its container, hence the `!`s.
const filled =
  "inline-flex h-9 pointer-coarse:h-11 items-center rounded-full bg-primary px-3 text-sm font-semibold text-on-primary! no-underline! hover:bg-primary-hover disabled:opacity-70";
const outlined =
  "inline-flex h-9 pointer-coarse:h-11 items-center rounded-full border border-border-strong px-3 text-sm font-semibold text-text-primary! no-underline! hover:bg-bg-tertiary";

/** Quick actions inside a pin's popup on an editable map. */
export function PlacePopupActions({ place }: { place: Place }) {
  const { base } = usePlaceActions();
  const href = `${base}/places/${place.id}`;

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2">
        {place.status === "want" && (
          <BeenButton placeId={place.id} rankHref={`${href}/rank`} className={filled} />
        )}
        {place.status === "been" && (
          <Link href={`${href}/rank`} scroll={false} className={place.rank === null ? filled : outlined}>
            {place.rank === null ? "Rank it" : "Re-rank"}
            <span className="sr-only">: {place.name}</span>
          </Link>
        )}
        <Link href={href} scroll={false} className={outlined}>
          Details<span className="sr-only"> of {place.name}</span>
        </Link>
        <Link href={`${href}/edit`} scroll={false} className={outlined}>
          Edit<span className="sr-only"> {place.name}</span>
        </Link>
      </div>
      {place.rank !== null && <RemoveFromRanking place={place} />}
    </div>
  );
}
