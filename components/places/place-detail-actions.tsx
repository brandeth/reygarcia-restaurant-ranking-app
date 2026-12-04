"use client";

import Link from "next/link";

import { RemoveFromRanking } from "@/components/ranking/remove-from-ranking";
import { TwoStepButton } from "@/components/ui/two-step-button";
import type { Place } from "@/lib/places/types";
import { BeenButton } from "./been-button";
import { usePlaceActions } from "./place-actions";

const filled =
  "inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-70";
const outlined =
  "inline-flex h-11 w-full items-center justify-center rounded-full border border-border-strong px-6 font-semibold text-text-primary hover:bg-bg-tertiary";

/** One obvious next step, then the quieter ways back. */
export function PlaceDetailActions({ place }: { place: Place }) {
  const { base, moveToWant } = usePlaceActions();
  const rankHref = `${base}/places/${place.id}/rank?from=details`;

  if (place.status === "want") {
    return <BeenButton placeId={place.id} rankHref={rankHref} className={filled} />;
  }

  const ranked = place.rank !== null;
  return (
    <div className="grid gap-2">
      <Link href={rankHref} scroll={false} className={ranked ? outlined : filled}>
        {ranked ? "Re-rank" : "Rank it"}
      </Link>
      <div className="flex flex-wrap items-start gap-x-6 gap-y-1">
        {ranked && <RemoveFromRanking place={place} />}
        <TwoStepButton
          label="Move to want to try"
          groupLabel={`Move ${place.name} to want to try`}
          question={
            ranked
              ? "Move it to want to try? It leaves your ranking, and its visits are cleared."
              : "Move it to want to try? Its visits are cleared."
          }
          confirmLabel="Move"
          pendingLabel="Moving…"
          action={() => moveToWant(place.id)}
        />
      </div>
    </div>
  );
}
