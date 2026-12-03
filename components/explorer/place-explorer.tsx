"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { MapLegend } from "@/components/map/map-legend";
import { filterPlaces, NO_FILTERS, type PlaceFilters } from "@/lib/places/filter";
import type { SortKey } from "@/lib/places/sort";
import type { LatLng, Place, PlaceStatus } from "@/lib/places/types";
import { FilterBar } from "./filter-bar";
import { PlaceRail } from "./place-rail";

type Props = {
  places: Place[];
  city?: string;
  fallbackCenter: LatLng;
  fallbackZoom: number;
  editable?: boolean;
};

const SWIPE_THRESHOLD = 24;

/**
 * One dataset, two lenses: the list and the map share selection and highlight.
 * From 640px the rail sits beside the map; below that it's a bottom sheet that
 * peeks over the map and expands. Same DOM in both cases, so nothing remounts.
 */
export function PlaceExplorer({
  places,
  city,
  fallbackCenter,
  fallbackZoom,
  editable = false,
}: Props) {
  const [tab, setTab] = useState<PlaceStatus>("been");
  const [sorts, setSorts] = useState<Record<PlaceStatus, SortKey>>({ been: "rank", want: "recent" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // New objects per request, so choosing the same place twice still acts.
  const [mapRequest, setMapRequest] = useState<{ id: string } | null>(null);
  const [scrollRequest, setScrollRequest] = useState<{ id: string } | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [filters, setFilters] = useState<PlaceFilters>(NO_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  // The one filtered list: both lenses get exactly this.
  const visible = useMemo(() => filterPlaces(places, filters), [places, filters]);
  const placesById = useMemo(() => new Map(visible.map((p) => [p.id, p])), [visible]);

  // Filtered out (or deleted): forget it, or clearing the filters later would
  // fly the map back to it.
  if (selectedId && !placesById.has(selectedId)) {
    setSelectedId(null);
    setMapRequest(null);
  }
  const selected = selectedId ? placesById.get(selectedId) : undefined;

  // "I've been" moves the selected place to the other tab: follow it there.
  const [shownStatus, setShownStatus] = useState(selected?.status);
  if (selected?.status !== shownStatus) {
    setShownStatus(selected?.status);
    if (selected) {
      setTab(selected.status);
      setScrollRequest({ id: selected.id });
    }
  }

  // Row → map: pan to the pin and open its popup. On phones, reveal the map.
  const selectFromList = useCallback((id: string) => {
    setSelectedId(id);
    setMapRequest({ id });
    setScrollRequest({ id });
    setExpanded(false);
  }, []);

  // Pin → list: show the right tab and bring the row into view.
  const selectFromMap = useCallback(
    (id: string) => {
      setSelectedId(id);
      const place = placesById.get(id);
      if (place) setTab(place.status);
      setScrollRequest({ id });
    },
    [placesById],
  );

  // Only clear if the closing popup is still the selected place: opening
  // another pin closes the previous popup first.
  const deselect = useCallback((id: string) => {
    setSelectedId((current) => (current === id ? null : current));
    setMapRequest((current) => (current?.id === id ? null : current));
  }, []);

  const scrollToRow = useCallback((id: string) => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollerRef.current
      ?.querySelector(`[data-place-id="${CSS.escape(id)}"]`)
      ?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
  }, []);

  useEffect(() => {
    if (scrollRequest) scrollToRow(scrollRequest.id);
  }, [scrollRequest, scrollToRow]);

  const changeTab = useCallback((next: PlaceStatus) => {
    setTab(next);
    scrollerRef.current?.scrollTo({ top: 0 });
  }, []);

  const changeFilters = useCallback(
    (next: PlaceFilters) => {
      setFilters(next);
      if (next.status && next.status !== filters.status) setTab(next.status);
      // While the panel is open, stay where the choices are.
      if (!filtersOpen) scrollerRef.current?.scrollTo({ top: 0 });
    },
    [filters.status, filtersOpen],
  );

  const changeFiltersOpen = useCallback((open: boolean) => {
    setFiltersOpen(open);
    // On phones the peeking sheet is too short for the choices.
    if (open) setExpanded(true);
    scrollerRef.current?.scrollTo({ top: 0 });
  }, []);

  const changeSort = useCallback((which: PlaceStatus, sort: SortKey) => {
    setSorts((current) => ({ ...current, [which]: sort }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-bg-secondary sm:flex">
      <section
        aria-label="Your places"
        // Collapsing shrinks the list, so re-check the selected row afterwards.
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === "height" && selectedId) {
            scrollToRow(selectedId);
          }
        }}
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-xl border-border bg-surface shadow-lg transition-[height] duration-200 motion-reduce:transition-none sm:static sm:h-full sm:w-1/2 sm:max-w-rail sm:shrink-0 sm:rounded-none sm:border-r sm:shadow-none ${
          expanded ? "h-[90%]" : "h-[45%]"
        }`}
      >
        <SheetHandle expanded={expanded} onChange={setExpanded} />
        <div ref={scrollerRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <PlaceRail
            places={visible}
            allPlaces={places}
            filterBar={
              <FilterBar
                places={places}
                shown={visible.length}
                filters={filters}
                onChange={changeFilters}
                open={filtersOpen}
                onOpenChange={changeFiltersOpen}
                onSearchFocus={() => setExpanded(true)}
              />
            }
            filtersOpen={filtersOpen}
            onClearFilters={() => changeFilters(NO_FILTERS)}
            city={city}
            tab={tab}
            onTabChange={changeTab}
            sorts={sorts}
            onSortChange={changeSort}
            selectedId={selectedId}
            highlightedId={highlightedId}
            editable={editable}
            onSelect={selectFromList}
            onHighlight={setHighlightedId}
          />
        </div>
      </section>

      {/* On phones the map stops just under the sheet's rounded top edge, so
          pins centre in the visible area and the attribution stays readable. */}
      <section
        aria-label="Map"
        // Tabbing into the map while the sheet covers it would hide focus.
        onFocusCapture={() => setExpanded(false)}
        className="absolute inset-x-0 top-0 bottom-[calc(45%-1.25rem)] isolate sm:relative sm:inset-auto sm:min-w-0 sm:flex-1"
      >
        <LazyPlaceMap
          places={visible}
          fitKey={filters}
          fallbackCenter={fallbackCenter}
          fallbackZoom={fallbackZoom}
          editable={editable}
          className="tm-map-under-sheet size-full"
          highlightedId={highlightedId}
          selectedId={selectedId}
          request={mapRequest}
          onSelect={selectFromMap}
          onDeselect={deselect}
          onChoose={selectFromList}
          onHighlight={setHighlightedId}
        />
        <MapLegend />
      </section>

      <p aria-live="polite" className="sr-only">
        {selected ? `${selected.name} selected on the map and in the list.` : ""}
      </p>
    </div>
  );
}

/** Phone-only: tap (or press) to toggle, or swipe up / down. */
function SheetHandle({ expanded, onChange }: { expanded: boolean; onChange: (v: boolean) => void }) {
  const startY = useRef(0);
  const swiped = useRef(false);

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    startY.current = e.clientY;
    swiped.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerUp(e: PointerEvent<HTMLButtonElement>) {
    const dy = e.clientY - startY.current;
    if (Math.abs(dy) < SWIPE_THRESHOLD) return;
    swiped.current = true;
    onChange(dy < 0);
  }

  return (
    <button
      type="button"
      aria-expanded={expanded}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onClick={(e) => {
        // A swipe also ends in a click; keyboard clicks have detail 0.
        if (swiped.current && e.detail !== 0) return;
        onChange(!expanded);
      }}
      className="grid h-11 w-full shrink-0 touch-none place-items-center rounded-t-xl sm:hidden"
    >
      <span className="sr-only">Expand list</span>
      <span aria-hidden="true" className="h-1.5 w-12 rounded-full bg-text-tertiary" />
    </button>
  );
}
