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
import { usePlaceActions } from "@/components/places/place-actions";
import { writeExplorerUrl } from "@/lib/places/explorer-url";
import { searchToView, viewToSearch } from "@/lib/places/filter-url";
import { useHydrated } from "@/lib/places/guest-store";
import type { SortKey } from "@/lib/places/sort";
import type { LatLng, Place, PlaceStatus } from "@/lib/places/types";
import { FilterBar } from "./filter-bar";
import { HiddenPlaceNotice } from "./hidden-place-notice";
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
 * Added in the last couple of days (dates are UTC, so a day's slack either
 * way). Keeps places that only come back, like the sample after "Start over",
 * from being announced as just added.
 */
function addedRecently(place: Place): boolean {
  const since = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return place.dateAdded >= since;
}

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

  // A place just added that the filters hide gets a notice, or saving it would
  // change nothing but the count. New means an id this list hasn't had, so
  // compare each new list with the last one. Not before hydration: guest mode
  // swaps the sample for this tab's copy then, which isn't an addition.
  const hydrated = useHydrated();

  // Filters and tab live in the URL too (?q=soho&price=2&tab=want), so a reload
  // or a shared link keeps them. Read once, after hydration: the server (and a
  // prerendered /guest) can't know the query, so it renders the unfiltered view.
  const { base } = usePlaceActions();
  const [urlRead, setUrlRead] = useState(false);
  if (hydrated && !urlRead) {
    setUrlRead(true);
    const view = searchToView(window.location.search);
    setFilters(view.filters);
    setTab(view.tab);
  }
  // Replaced, not pushed: every letter typed would otherwise be a Back step.
  useEffect(() => {
    if (urlRead) writeExplorerUrl(base, viewToSearch({ filters, tab }));
  }, [urlRead, base, filters, tab]);

  const [seenPlaces, setSeenPlaces] = useState<Place[] | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  if (hydrated && seenPlaces !== places) {
    if (seenPlaces) {
      const before = new Set(seenPlaces.map((p) => p.id));
      const added = places.filter((p) => !before.has(p.id) && addedRecently(p));
      if (added.length > 0) setAddedId(added[added.length - 1].id);
    }
    setSeenPlaces(places);
  }
  // Once it shows (filters changed) or is gone, the notice has done its job.
  if (addedId && (placesById.has(addedId) || !places.some((p) => p.id === addedId))) {
    setAddedId(null);
  }
  const hiddenPlace = addedId ? (places.find((p) => p.id === addedId) ?? null) : null;
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);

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

  // "Show it" disappears with the notice: focus the row it brought into view.
  useEffect(() => {
    if (!focusRequest) return;
    const row = scrollerRef.current?.querySelector<HTMLElement>(`[data-place-id="${CSS.escape(focusRequest.id)}"]`);
    const target = row?.matches("button, a") ? row : row?.querySelector<HTMLElement>("a, button");
    target?.focus({ preventScroll: true });
  }, [focusRequest]);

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

  // Clear what hides it, then select it as a row would: its tab, its pin.
  const showHidden = useCallback(() => {
    if (!hiddenPlace) return;
    const { id, status } = hiddenPlace;
    setFilters(NO_FILTERS);
    setFiltersOpen(false);
    setAddedId(null);
    setTab(status);
    setSelectedId(id);
    setMapRequest({ id });
    setScrollRequest({ id });
    setFocusRequest({ id });
    setStop((current) => (current === "collapsed" ? "half" : current));
  }, [hiddenPlace]);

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
              <>
                <FilterBar
                  places={places}
                  shown={visible.length}
                  filters={filters}
                  onChange={changeFilters}
                  open={filtersOpen}
                  onOpenChange={changeFiltersOpen}
                  onSearchFocus={() => setStop("full")}
                />
                {/* No room for it in the collapsed sheet, which has the count. */}
                <div className={collapsed ? "max-sm:hidden" : ""}>
                  <HiddenPlaceNotice
                    place={hiddenPlace}
                    onShow={showHidden}
                    onDismiss={() => {
                      setAddedId(null);
                      // The button goes with the notice: back to the search above it.
                      scrollerRef.current?.querySelector<HTMLElement>('input[type="search"]')?.focus();
                    }}
                  />
                </div>
              </>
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
