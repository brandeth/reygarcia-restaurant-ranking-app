"use client";

import Image from "next/image";
import { useEffect, useId, useRef, type ReactNode } from "react";

import { LazyMiniMap } from "@/components/map/lazy-mini-map";
import { formatDate, priceLabel, websiteLabel } from "@/lib/places/format";
import { hasLocation, type Place } from "@/lib/places/types";
import { PlaceAvatar } from "./place-avatar";
import { PriceMark } from "./price-mark";

type Props = {
  place: Place;
  /** How many places are ranked, for "#3 of 14". */
  rankedCount: number;
  /** Ranking and status actions, shown under the summary. */
  actions?: ReactNode;
  /** Shown under the photo, e.g. buttons to add or change it. */
  photoActions?: ReactNode;
  /** Shown when there's no location, e.g. a link to add one. */
  addLocation?: ReactNode;
  footer?: ReactNode;
};

/**
 * Everything about one place. It only displays: actions come in as slots, so
 * guest mode can show the same view with its own.
 */
export function PlaceDetail({ place, rankedCount, actions, photoActions, addLocation, footer }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const baseId = useId();

  // Changing the status or rank swaps out the button that did it, so move
  // focus to the name. The status line below announces what changed.
  const standing = `${place.status}:${place.rank}`;
  const lastStanding = useRef(standing);
  useEffect(() => {
    if (lastStanding.current === standing) return;
    lastStanding.current = standing;
    headingRef.current?.focus();
  }, [standing]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative grid flex-1 content-start gap-6 overflow-y-auto px-6 pt-1 pb-6">
        <div className="grid gap-4">
          <div className="flex items-start gap-4">
            {/* The photo has its own spot below, so this stays the initial. */}
            <PlaceAvatar place={{ ...place, photo: null }} size="lg" />
            <div className="grid min-w-0 gap-1.5">
              <h3 ref={headingRef} tabIndex={-1} className="text-2xl wrap-break-word outline-none">
                {place.name}
              </h3>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="rounded-sm bg-bg-secondary px-1.5 py-0.5 text-xs font-semibold tracking-wide uppercase">
                  {place.cuisine}
                </span>
                {place.specialty}
              </p>
            </div>
          </div>
          <Standing place={place} rankedCount={rankedCount} />
          {actions}
        </div>

        {(place.photo || photoActions) && (
          <div className="grid gap-2">
            {place.photo && (
              <Image
                src={place.photo}
                alt={`Your photo from ${place.name}`}
                width={480}
                height={320}
                unoptimized
                className="aspect-3/2 w-full rounded-lg border border-border bg-bg-secondary object-cover"
              />
            )}
            {photoActions}
          </div>
        )}

        <section aria-labelledby={`${baseId}-note`}>
          <h4 id={`${baseId}-note`} className="mb-1 text-sm font-semibold text-text-primary">
            Note
          </h4>
          {/* Keeps the line breaks people type. */}
          <p className="wrap-break-word whitespace-pre-line">{place.note || "No note yet."}</p>
        </section>

        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 text-sm [&_dd]:wrap-break-word [&_dd]:text-text-primary">
          {place.priceLevel !== null && (
            <>
              <dt>Price</dt>
              <dd>
                <PriceMark level={place.priceLevel} />
                <span aria-hidden="true"> · {priceLabel(place.priceLevel)?.split(",")[0]}</span>
              </dd>
            </>
          )}
          {place.status === "been" && place.visits > 0 && (
            <>
              <dt>Visits</dt>
              <dd>
                {place.visits}
                {place.visitedOn && `, last on ${formatDate(place.visitedOn)}`}
              </dd>
            </>
          )}
          {place.tags.length > 0 && (
            <>
              <dt>Tags</dt>
              <dd>
                <ul role="list" className="flex flex-wrap gap-1.5">
                  {place.tags.map((tag) => (
                    <li key={tag} className="max-w-full rounded-full border border-border bg-bg-secondary px-2.5 py-0.5">
                      {tag.replace(/-/g, " ")}
                    </li>
                  ))}
                </ul>
              </dd>
            </>
          )}
          {place.website && (
            <>
              <dt>Website</dt>
              <dd>
                <a
                  href={place.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  {websiteLabel(place.website)}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </dd>
            </>
          )}
          <dt>Added</dt>
          <dd>{formatDate(place.dateAdded)}</dd>
        </dl>

        <section aria-labelledby={`${baseId}-where`} className="grid gap-2">
          <h4 id={`${baseId}-where`} className="text-sm font-semibold text-text-primary">
            Where
          </h4>
          {(place.area || place.address) && (
            <p className="text-sm wrap-break-word">
              {[place.area, place.address].filter(Boolean).join(" · ")}
            </p>
          )}
          {hasLocation(place) ? (
            <div className="isolate h-44 overflow-hidden rounded-lg border border-border">
              <LazyMiniMap place={place} />
            </div>
          ) : (
            <p className="flex flex-wrap gap-x-3 text-sm">Not on the map yet. {addLocation}</p>
          )}
        </section>
      </div>

      {footer && (
        <div className="flex items-center justify-between gap-3 border-t border-border bg-surface px-6 py-4">
          {footer}
        </div>
      )}
    </div>
  );
}

/** Rank or status, as the first thing you read after the name. */
function Standing({ place, rankedCount }: Pick<Props, "place" | "rankedCount">) {
  const isTop = place.rank === 1;
  return (
    <p
      role="status"
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 font-semibold text-text-primary ${
        isTop ? "border-highlight/60 bg-highlight/15" : "border-border bg-bg-secondary"
      }`}
    >
      {place.rank !== null ? (
        <>
          <span className="font-display text-3xl tabular-nums">
            <span className="sr-only">Ranked </span>#{place.rank}
          </span>
          <span className="grid text-sm">
            {isTop && <span>Your top pick</span>}
            <span className="font-normal text-text-secondary">
              of {rankedCount} ranked {rankedCount === 1 ? "place" : "places"}
            </span>
          </span>
        </>
      ) : place.status === "been" ? (
        "Been, not ranked yet"
      ) : (
        <>
          <span
            aria-hidden="true"
            className="grid size-6 place-items-center rounded-full bg-highlight text-sm text-on-highlight"
          >
            ★
          </span>
          Want to try
        </>
      )}
    </p>
  );
}

export function PlaceDetailSkeleton() {
  return (
    <div role="status" className="grid gap-6 px-6 pt-1 pb-6">
      <span className="sr-only">Loading this place…</span>
      <div aria-hidden="true" className="flex gap-4">
        <div className="size-16 rounded-lg bg-bg-tertiary" />
        <div className="grid flex-1 content-start gap-2">
          <div className="h-8 w-2/3 rounded-md bg-bg-tertiary" />
          <div className="h-5 w-1/2 rounded-sm bg-bg-secondary" />
        </div>
      </div>
      <div aria-hidden="true" className="h-18 rounded-lg bg-bg-secondary" />
      <div aria-hidden="true" className="h-24 rounded-md bg-bg-secondary" />
      <div aria-hidden="true" className="h-44 rounded-lg bg-bg-secondary" />
    </div>
  );
}
