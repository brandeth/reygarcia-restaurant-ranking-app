"use client";

import type { Place } from "@/lib/places/types";

type Props = {
  /** A place just added that the search and filters hide, or null. */
  place: Place | null;
  onShow: () => void;
  onDismiss: () => void;
};

/**
 * Saving a place the filters hide would otherwise change nothing but the
 * count. Always mounted, so the message is announced (politely, without
 * moving focus) when it appears.
 */
export function HiddenPlaceNotice({ place, onShow, onDismiss }: Props) {
  return (
    <div
      className={
        place
          ? "mt-2 flex items-center gap-2 rounded-lg border border-border-strong bg-bg-secondary py-1.5 pr-1.5 pl-3"
          : ""
      }
    >
      <p aria-live="polite" className="min-w-0 flex-1 text-sm text-text-primary">
        {place && (
          <>
            <span className="font-semibold">{place.name}</span> is saved, but your search and
            filters hide it.
          </>
        )}
      </p>
      {place && (
        <>
          <button
            type="button"
            onClick={onShow}
            className="h-9 shrink-0 rounded-full border border-border-strong bg-surface px-3.5 text-sm font-semibold text-text-primary hover:bg-bg-tertiary pointer-coarse:h-11"
          >
            Show it
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="grid size-9 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-bg-tertiary hover:text-text-primary pointer-coarse:size-11"
          >
            <span className="sr-only">Dismiss</span>
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
