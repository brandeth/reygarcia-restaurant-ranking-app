"use client";

import Link from "next/link";
import { memo } from "react";

import { PlaceAvatar } from "@/components/places/place-avatar";
import { usePlaceActions } from "@/components/places/place-actions";
import { PriceMark } from "@/components/places/price-mark";
import { RemoveFromRanking } from "@/components/ranking/remove-from-ranking";
import { hasLocation, type Place } from "@/lib/places/types";

type Props = {
  place: Place;
  selected: boolean;
  /** Its pin is hovered or focused on the map. */
  highlighted: boolean;
  editable: boolean;
  onSelect: (id: string) => void;
  onHighlight: (id: string | null) => void;
};

/** One place in the rail. Selecting it moves the map to its pin. */
export const PlaceRow = memo(function PlaceRow({
  place,
  selected,
  highlighted,
  editable,
  onSelect,
  onHighlight,
}: Props) {
  const { base } = usePlaceActions();
  const isTop = place.rank === 1;
  const located = hasLocation(place);

  const surface = isTop
    ? "border-highlight/60 bg-highlight/15"
    : selected
      ? "border-primary bg-primary-subtle"
      : highlighted
        ? "border-border-strong bg-bg-tertiary"
        : "border-transparent hover:bg-bg-tertiary";
  // The #1 row keeps its honey surface, so selection shows as a ring there.
  const ring = isTop && (selected || highlighted) ? "ring-2 ring-primary" : "";
  const rowClass = `flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${surface} ${ring}`;

  const content = (
    <>
      {place.rank !== null && (
        <span
          className={`w-8 shrink-0 text-center font-display text-rank font-semibold tabular-nums ${isTop ? "text-primary" : "text-text-primary"}`}
        >
          <span className="sr-only">Ranked </span>
          {place.rank}
        </span>
      )}
      <PlaceAvatar place={place} />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-text-primary">{place.name}</span>
          <span className="max-w-28 shrink-0 truncate rounded-sm bg-bg-secondary px-1.5 py-0.5 text-xs font-semibold tracking-wide text-text-secondary uppercase">
            {place.cuisine}
          </span>
        </span>
        <span className="truncate text-sm text-text-secondary">
          {[place.area, place.status === "been" && place.visits > 0 && `been ${place.visits}×`]
            .filter(Boolean)
            .join(" · ")}
        </span>
        {place.tags.length > 0 && (
          <span className="truncate text-xs font-normal text-text-secondary">
            <span className="sr-only">Tags: </span>
            {place.tags.map((t) => t.replace(/-/g, " ")).join(", ")}
          </span>
        )}
      </span>
      <span className="grid shrink-0 justify-items-end gap-1">
        <PriceMark level={place.priceLevel} />
        {isTop && (
          <span className="rounded-sm bg-highlight px-1.5 py-0.5 text-xs font-semibold tracking-wide text-on-highlight uppercase">
            Top pick
          </span>
        )}
      </span>
    </>
  );

  const linkClass = "inline-block font-semibold text-primary underline underline-offset-2 pointer-coarse:py-3";
  // Unplaced places say so here; pinned ones can also do this from the popup.
  const rankLink = editable && place.status === "been" && (place.rank === null || !located) && (
    <Link href={`${base}/places/${place.id}/rank`} scroll={false} className={linkClass}>
      {place.rank === null ? "Rank it" : "Re-rank"}
      <span className="sr-only">: {place.name}</span>
    </Link>
  );

  const detailsLink = editable && (
    <Link href={`${base}/places/${place.id}`} scroll={false} className={linkClass}>
      Details<span className="sr-only"> of {place.name}</span>
    </Link>
  );

  // No pin to go to: show the details, plus ways to act on it.
  if (!located) {
    return (
      <div data-place-id={place.id}>
        <div className={rowClass}>{content}</div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 pb-2 text-sm text-text-secondary">
          Not on the map yet.
          {editable && (
            <Link href={`${base}/places/${place.id}/edit`} scroll={false} className={linkClass}>
              Add a location<span className="sr-only"> for {place.name}</span>
            </Link>
          )}
          {detailsLink}
          {rankLink}
          {editable && place.rank !== null && <RemoveFromRanking place={place} />}
        </div>
      </div>
    );
  }

  const row = (
    <button
      type="button"
      data-place-id={place.id}
      aria-current={selected || undefined}
      onClick={() => onSelect(place.id)}
      // Mouse only: touch fires enter without a matching leave.
      onPointerEnter={(e) => e.pointerType === "mouse" && onHighlight(place.id)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHighlight(null)}
      onFocus={() => onHighlight(place.id)}
      onBlur={() => onHighlight(null)}
      className={`${rowClass} scroll-mt-40 scroll-mb-12`}
    >
      {content}
    </button>
  );

  // The popup has this too, but by keyboard it's a long way from the list.
  const showDetails = selected && detailsLink;
  if (!rankLink && !showDetails) return row;
  return (
    <>
      {row}
      <p className="flex gap-4 px-3 pt-1 pb-2 text-sm">
        {showDetails}
        {rankLink}
      </p>
    </>
  );
});
