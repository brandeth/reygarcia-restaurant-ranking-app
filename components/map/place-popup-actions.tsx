"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { RemoveFromRanking } from "@/components/ranking/remove-from-ranking";
import { markAsBeen } from "@/lib/places/actions";
import type { Place } from "@/lib/places/types";

/** Quick actions inside a pin's popup on the signed-in map. */
export function PlacePopupActions({ place }: { place: Place }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const router = useRouter();
  const rankHref = `/map/places/${place.id}/rank`;

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2">
        {place.status === "want" && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await markAsBeen(place.id);
                setError(result.error);
                // Straight into the first comparison; "Rank later" is one tap away.
                if (!result.error) router.push(rankHref, { scroll: false });
              })
            }
            className="h-9 rounded-full bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-70"
          >
            {pending ? "Saving…" : "I've been"}
          </button>
        )}
        {place.status === "been" && (
          <Link
            href={rankHref}
            scroll={false}
            className={
              place.rank === null
                ? "inline-flex h-9 items-center rounded-full bg-primary px-3 text-sm font-semibold text-on-primary! no-underline! hover:bg-primary-hover"
                : "inline-flex h-9 items-center rounded-full border border-border-strong px-3 text-sm font-semibold text-text-primary! no-underline! hover:bg-bg-tertiary"
            }
          >
            {place.rank === null ? "Rank it" : "Re-rank"}
            <span className="sr-only">: {place.name}</span>
          </Link>
        )}
        <Link
          href={`/map/places/${place.id}/edit`}
          scroll={false}
          className="inline-flex h-9 items-center rounded-full border border-border-strong px-3 text-sm font-semibold text-text-primary! no-underline! hover:bg-bg-tertiary"
        >
          Edit<span className="sr-only"> {place.name}</span>
        </Link>
      </div>
      {place.rank !== null && <RemoveFromRanking place={place} />}
      {error && (
        <p role="alert" className="m-0! text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
