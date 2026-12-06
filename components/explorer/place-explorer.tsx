"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";

import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { MapLegend } from "@/components/map/map-legend";
import { filterPlaces, isFiltering, NO_FILTERS, type PlaceFilters } from "@/lib/places/filter";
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
  /** A line under the rail's heading, e.g. guest mode's note. */
  notice?: ReactNode;
};

const SWIPE_THRESHOLD = 24;

/** Where the phone's list sheet can rest, lowest first. */
const STOPS = ["collapsed", "half", "full"] as const;
type SheetStop = (typeof STOPS)[number];

/**
 * One dataset, two lenses: the list and the map share selection and highlight.
 * From 640px the rail sits beside the map; below that it's a bottom sheet that
 * rests at three heights over the map. Same DOM in both cases, so nothing remounts.
 */
export function PlaceExplorer({
  places,
  city,
  fallbackCenter,
  fallbackZoom,
  editable = false,
  notice,
}: Props) {
  const [tab, setTab] = useState<PlaceStatus>("been");
  const [sorts, setSorts] = useState<Record<PlaceStatus, SortKey>>({ been: "rank", want: "recent" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  // New objects per request, so choosing the same place twice still acts.
  const [mapRequest, setMapRequest] = useState<{ id: string } | null>(null);
  const [scrollRequest, setScrollRequest] = useState<{ id: string } | null>(null);
  const [stop, setStop] = useState<SheetStop>("half");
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
  // A row can belong to the other tab (the matches shown when this tab has
  // none, or a cluster's list): show it in its own tab.
  const selectFromList = useCallback(
    (id: string) => {
      setSelectedId(id);
      const place = placesById.get(id);
      if (place) setTab(place.status);
      setMapRequest({ id });
      setScrollRequest({ id });
      setStop("half");
    },
    [placesById],
  );

  // Pin → list: show the right tab and bring the row into view.
  const selectFromMap = useCallback(
    (id: string) => {
      setSelectedId(id);
      const place = placesById.get(id);
      if (place) setTab(place.status);
      setScrollRequest({ id });
      // Its row is the other half of the answer.
      setStop((current) => (current === "collapsed" ? "half" : current));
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
    // On phones the half-height sheet is too short for the choices.
    if (open) setStop("full");
    scrollerRef.current?.scrollTo({ top: 0 });
  }, []);

  const changeStop = useCallback((next: SheetStop) => {
    setStop(next);
    // No room for the choices down there.
    if (next === "collapsed") setFiltersOpen(false);
  }, []);

  const changeSort = useCallback((which: PlaceStatus, sort: SortKey) => {
    setSorts((current) => ({ ...current, [which]: sort }));
  }, []);

  // Collapsed leaves the controls and search, plus the result count if filtering.
  const collapsed = stop === "collapsed";
  const collapsedHeight = isFiltering(filters) ? "9.75rem" : "6.75rem";

  return (
    <div
      style={{ "--sheet-rest": collapsed ? collapsedHeight : "45%" } as CSSProperties}
      className="absolute inset-0 overflow-hidden bg-bg-secondary sm:flex"
    >
      <section
        aria-label="Your places"
        // Collapsing shrinks the list, so re-check the selected row afterwards.
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === "height" && selectedId) {
            scrollToRow(selectedId);
          }
        }}
        className={`absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-xl border-border bg-surface shadow-lg transition-[height] duration-200 motion-reduce:transition-none sm:static sm:h-full sm:w-1/2 sm:max-w-rail sm:shrink-0 sm:rounded-none sm:border-r sm:shadow-none ${
          stop === "full" ? "h-[90%]" : "h-(--sheet-rest)"
        }`}
      >
        <SheetControls stop={stop} onChange={changeStop} />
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
                onSearchFocus={() => setStop("full")}
              />
            }
            filtersOpen={filtersOpen}
            collapsed={collapsed}
            onClearFilters={() => changeFilters(NO_FILTERS)}
            cuisine={filters.cuisines[0] ?? null}
            onCuisineChange={(c) => changeFilters({ ...filters, cuisines: c ? [c] : [] })}
            city={city}
            notice={notice}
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
        onFocusCapture={() => setStop((current) => (current === "full" ? "half" : current))}
        className="absolute inset-x-0 top-0 bottom-[calc(var(--sheet-rest)-1.25rem)] isolate sm:relative sm:inset-auto sm:min-w-0 sm:flex-1"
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

/**
 * Phone-only. Swipe to move one stop; the handle and the button do the same
 * by tap or keyboard, so nothing needs a gesture.
 */
function SheetControls({ stop, onChange }: { stop: SheetStop; onChange: (stop: SheetStop) => void }) {
  const startY = useRef(0);
  const swiped = useRef(false);
  const collapsed = stop === "collapsed";

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    startY.current = e.clientY;
    swiped.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerUp(e: PointerEvent<HTMLButtonElement>) {
    const dy = e.clientY - startY.current;
    if (Math.abs(dy) < SWIPE_THRESHOLD) return;
    swiped.current = true;
    const next = STOPS[STOPS.indexOf(stop) + (dy < 0 ? 1 : -1)];
    if (next) onChange(next);
  }

  return (
    <div className="relative shrink-0 sm:hidden">
      <button
        type="button"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onClick={(e) => {
          // A swipe also ends in a click; keyboard clicks have detail 0.
          if (swiped.current && e.detail !== 0) return;
          onChange(stop === "half" ? "full" : "half");
        }}
        className="grid h-11 w-full touch-none place-items-center rounded-t-xl"
      >
        <span className="sr-only">{collapsed ? "Show list" : stop === "half" ? "Expand list" : "Shrink list"}</span>
        <span aria-hidden="true" className="h-1.5 w-12 rounded-full bg-text-tertiary" />
      </button>
      <button
        type="button"
        onClick={() => onChange(collapsed ? "half" : "collapsed")}
        className="absolute top-0 right-2 grid size-11 place-items-center rounded-full text-text-secondary hover:text-text-primary focus-visible:-outline-offset-4!"
      >
        <span className="sr-only">{collapsed ? "Show list" : "Hide list"}</span>
        <svg
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={collapsed ? "m18 15-6-6-6 6" : "m6 9 6 6 6-6"} />
        </svg>
      </button>
    </div>
  );
}
