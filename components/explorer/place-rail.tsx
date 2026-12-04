"use client";

import { useId, useMemo, useRef, type KeyboardEvent, type ReactNode } from "react";

import { arrangePlaces, RANKED_SORTS, WANT_SORTS, type SortKey } from "@/lib/places/sort";
import type { Place, PlaceStatus } from "@/lib/places/types";
import { PlaceRow } from "./place-row";

type Props = {
  /** The places that match the filters. */
  places: Place[];
  allPlaces: Place[];
  filterBar: ReactNode;
  filtersOpen: boolean;
  /** Phones only: the sheet is down, with just the search showing. */
  collapsed: boolean;
  onClearFilters: () => void;
  /** Shown as a chip when the map is about one city (the guest sample). */
  city?: string;
  notice?: ReactNode;
  tab: PlaceStatus;
  onTabChange: (tab: PlaceStatus) => void;
  sorts: Record<PlaceStatus, SortKey>;
  onSortChange: (tab: PlaceStatus, sort: SortKey) => void;
  selectedId: string | null;
  highlightedId: string | null;
  editable: boolean;
  onSelect: (id: string) => void;
  onHighlight: (id: string | null) => void;
};

const TABS: PlaceStatus[] = ["been", "want"];

export function PlaceRail({
  places,
  allPlaces,
  filterBar,
  filtersOpen,
  collapsed,
  onClearFilters,
  city,
  notice,
  tab,
  onTabChange,
  sorts,
  onSortChange,
  selectedId,
  highlightedId,
  editable,
  onSelect,
  onHighlight,
}: Props) {
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<PlaceStatus, HTMLButtonElement | null>>>({});

  const rankedCount = places.filter((p) => p.rank !== null).length;
  const wantCount = places.filter((p) => p.status === "want").length;
  const labels: Record<PlaceStatus, { label: string; count: number }> = {
    been: { label: "Ranked", count: rankedCount },
    want: { label: "Want to try", count: wantCount },
  };

  const groups = useMemo(
    () => arrangePlaces(places.filter((p) => p.status === tab), sorts[tab]),
    [places, tab, sorts],
  );
  const sortOptions = tab === "been" ? RANKED_SORTS : WANT_SORTS;

  // Tabs pattern: arrows move between tabs, Tab moves on to the panel.
  function onTabKeyDown(event: KeyboardEvent) {
    const next =
      event.key === "Home" ? "been"
      : event.key === "End" ? "want"
      : event.key === "ArrowRight" || event.key === "ArrowLeft" ? (tab === "been" ? "want" : "been")
      : null;
    if (!next) return;
    event.preventDefault();
    onTabChange(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <>
      <div className={`grid gap-2 px-4 pt-1 pb-2 sm:px-6 sm:pt-6 ${collapsed ? "max-sm:hidden" : ""}`}>
        <p className="flex items-center gap-2 text-sm text-text-secondary">
          {city && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-secondary px-3 py-1 font-semibold text-text-primary">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />
              {city}
            </span>
          )}
          {allPlaces.length} {allPlaces.length === 1 ? "place" : "places"} ·{" "}
          {allPlaces.filter((p) => p.rank !== null).length} ranked
        </p>
        {/* Phones need the room for search and the list itself. */}
        <h2 className="text-2xl max-sm:sr-only">Your top tables</h2>
        <p className="hidden text-sm sm:block">
          Ranked head-to-head, so your #3 really is better than your #4. No five-star mush.
        </p>
        {notice}
      </div>

      {/* Open, the choices scroll with the page instead of inside a small box. */}
      <div className={`z-10 mb-2 bg-surface px-4 sm:px-6 ${filtersOpen ? "" : "sticky top-0"}`}>
        {filterBar}
        {/* Hidden rather than clipped, so focus can't land out of sight. */}
        <div
          className={`flex items-center justify-between gap-3 border-b border-border ${collapsed ? "max-sm:hidden" : ""}`}
        >
          <div role="tablist" aria-label="Your places" onKeyDown={onTabKeyDown} className="flex shrink-0 gap-4">
            {TABS.map((t) => (
              <button
                key={t}
                ref={(el) => {
                  tabRefs.current[t] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${t}`}
                aria-selected={tab === t}
                aria-controls={`${baseId}-panel`}
                tabIndex={tab === t ? 0 : -1}
                onClick={() => onTabChange(t)}
                className={`-mb-px h-11 border-b-2 text-sm font-semibold transition-colors ${
                  tab === t
                    ? "border-primary text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                {labels[t].label} <span className="font-normal">{labels[t].count}</span>
              </button>
            ))}
          </div>
          <div className="min-w-0 text-sm">
            <label htmlFor={`${baseId}-sort`} className="sr-only">
              Sort by
            </label>
            <select
              id={`${baseId}-sort`}
              value={sorts[tab]}
              onChange={(e) => onSortChange(tab, e.target.value as SortKey)}
              className="h-11 w-full rounded-md bg-surface px-1 font-semibold text-text-primary"
            >
              {sortOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${baseId}-panel`}
        aria-labelledby={`${baseId}-tab-${tab}`}
        className={`px-2 pb-6 sm:px-3 ${collapsed ? "max-sm:hidden" : ""}`}
      >
        {groups.length === 0 && allPlaces.some((p) => p.status === tab) && (
          <NoMatches
            otherCount={places.length}
            otherLabel={labels[tab === "been" ? "want" : "been"].label}
            // Both buttons disappear, so focus moves to the tab now showing.
            onShowOther={() => {
              const other = tab === "been" ? "want" : "been";
              onTabChange(other);
              tabRefs.current[other]?.focus();
            }}
            onClear={() => {
              onClearFilters();
              tabRefs.current[tab]?.focus();
            }}
          />
        )}
        {groups.length === 0 && !allPlaces.some((p) => p.status === tab) && (
          <p className="px-3 py-4 text-sm">
            {tab === "been"
              ? "Nothing here yet. Places you've been to show up here, ready to rank."
              : "Nothing on your list. Save somewhere you want to try and it shows up here."}
          </p>
        )}
        {groups.map((group) => {
          const List = group.ordered ? "ol" : "ul";
          return (
            <div key={group.key}>
              {group.label && (
                <h3 className="px-3 pt-4 pb-1 font-body text-sm font-semibold">{group.label}</h3>
              )}
              {/* role="list": Safari drops list semantics when bullets are removed. */}
              <List role="list" aria-label={group.label ?? labels[tab].label} className="grid gap-1">
                {group.places.map((place) => (
                  <li key={place.id}>
                    <PlaceRow
                      place={place}
                      selected={selectedId === place.id}
                      highlighted={highlightedId === place.id}
                      editable={editable}
                      onSelect={onSelect}
                      onHighlight={onHighlight}
                    />
                  </li>
                ))}
              </List>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** The filters hide everything in this tab: say so, and offer the ways out. */
function NoMatches({
  otherCount,
  otherLabel,
  onShowOther,
  onClear,
}: {
  otherCount: number;
  otherLabel: string;
  onShowOther: () => void;
  onClear: () => void;
}) {
  const button =
    "h-11 rounded-full border border-border-strong px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary";
  return (
    <div className="grid justify-items-start gap-3 px-3 py-4">
      <p className="text-sm">
        {otherCount > 0 ? "No matches in this list." : "No places match your search and filters."}
      </p>
      <div className="flex flex-wrap gap-2">
        {otherCount > 0 && (
          <button type="button" onClick={onShowOther} className={button}>
            See {otherCount} in {otherLabel}
          </button>
        )}
        <button type="button" onClick={onClear} className={button}>
          Clear search and filters
        </button>
      </div>
    </div>
  );
}
