"use client";

import "leaflet/dist/leaflet.css";
import "./map.css";

import { useEffect, useMemo, useRef } from "react";
import { latLngBounds, type FitBoundsOptions, type LatLngBoundsExpression } from "leaflet";
import { MapContainer, useMap, ZoomControl } from "react-leaflet";

import { hasLocation, type LatLng, type LocatedPlace, type Place } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { useRemountOnReveal } from "@/lib/use-remount-on-reveal";
import { BaseTiles, ResizeWithContainer } from "./map-base";
import { PinLayer } from "./pin-layer";

export type PlaceMapProps = {
  places: Place[];
  /** Used when there are no places to fit. */
  fallbackCenter: LatLng;
  fallbackZoom: number;
  /** Changes when the filters do: the map then fits whatever is left. */
  fitKey?: unknown;
  /** Show edit / "I've been" actions in popups (the signed-in map). */
  editable?: boolean;
  className?: string;
  /** Linkage with the list. All optional: the map also works on its own. */
  selectedId?: string | null;
  highlightedId?: string | null;
  /** Pan to this place and open its popup. A new object repeats the request. */
  request?: { id: string } | null;
  onSelect?: (id: string) => void;
  onDeselect?: (id: string) => void;
  onHighlight?: (id: string | null) => void;
  /** A place picked from a cluster's own list (several in one building). */
  onChoose?: (id: string) => void;
};

const FIT_OPTIONS = { padding: [48, 48], maxZoom: 15 } satisfies FitBoundsOptions;

/** Typing changes the results with every letter: move once it settles. */
const FIT_DELAY_MS = 250;

export default function PlaceMap({
  places,
  fallbackCenter,
  fallbackZoom,
  fitKey,
  editable = false,
  className,
  selectedId = null,
  highlightedId = null,
  request = null,
  onSelect,
  onDeselect,
  onHighlight,
  onChoose,
}: PlaceMapProps) {
  const scheme = useColorScheme();
  const mapKey = useRemountOnReveal();

  // Places without a location stay in the list but can't be pinned.
  const located = useMemo(() => places.filter(hasLocation), [places]);

  const bounds = useMemo<LatLngBoundsExpression | undefined>(() => {
    if (located.length === 0) return undefined;
    return latLngBounds(located.map((p) => [p.lat, p.lng]));
  }, [located]);

  // MapContainer only applies className on creation, so theme-dependent
  // classes live on a wrapper that React can update.
  return (
    <div
      className={[scheme === "dark" && "tm-map--dark", className]
        .filter(Boolean)
        .join(" ")}
    >
      <MapContainer
        key={mapKey}
        className="tm-map size-full"
        // Fit every pin (including far-flung outliers) on first render.
        bounds={bounds}
        boundsOptions={FIT_OPTIONS}
        center={bounds ? undefined : [fallbackCenter.lat, fallbackCenter.lng]}
        zoom={bounds ? undefined : fallbackZoom}
        scrollWheelZoom
        zoomControl={false}
      >
        <ZoomControl position="bottomleft" />
        <BaseTiles />
        <ResizeWithContainer />
        <FitToPlaces places={located} fitKey={fitKey} request={request} />

        <PinLayer
          places={located}
          editable={editable}
          selectedId={selectedId}
          highlightedId={highlightedId}
          request={request}
          onSelect={onSelect}
          onDeselect={onDeselect}
          onHighlight={onHighlight}
          onChoose={onChoose}
        />
      </MapContainer>
    </div>
  );
}

/**
 * Keeps the visible pins in view. Refits when the filters change which places
 * show, or when a place turns up outside the current view (just added, or moved).
 * Anything else, like a new rank, leaves the map where the user put it.
 * A new request to fly to one pinned place wins: it comes with the change (e.g.
 * clearing the filters to show a place) and a refit would cut the flight short.
 */
function FitToPlaces({
  places,
  fitKey,
  request,
}: {
  places: LocatedPlace[];
  fitKey: unknown;
  request: { id: string } | null;
}) {
  const map = useMap();
  // The map is created already fitted to these.
  const last = useRef({ places, fitKey, request });

  useEffect(() => {
    // (Only if it has a pin to fly to; otherwise refit as usual.)
    if (request && request !== last.current.request && places.some((p) => p.id === request.id)) {
      last.current = { places, fitKey, request };
      return;
    }
    const spots = (list: LocatedPlace[]) => new Set(list.map((p) => `${p.id}:${p.lat},${p.lng}`));
    const before = spots(last.current.places);
    const now = spots(places);
    const sameSpots = before.size === now.size && [...now].every((s) => before.has(s));
    const added = places.filter((p) => !before.has(`${p.id}:${p.lat},${p.lng}`));
    const filtered = last.current.fitKey !== fitKey;
    if (sameSpots || places.length === 0) {
      last.current = { places, fitKey, request };
      return;
    }
    if (!filtered && !added.some((p) => !map.getBounds().contains([p.lat, p.lng]))) {
      last.current = { places, fitKey, request };
      return;
    }

    const timer = window.setTimeout(() => {
      last.current = { places, fitKey, request };
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const bounds = latLngBounds(places.map((p) => [p.lat, p.lng]));
      if (reduceMotion) map.fitBounds(bounds, { ...FIT_OPTIONS, animate: false });
      else map.flyToBounds(bounds, { ...FIT_OPTIONS, duration: 0.6 });
    }, FIT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [map, places, fitKey, request]);

  return null;
}
