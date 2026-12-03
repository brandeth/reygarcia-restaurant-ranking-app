"use client";

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { latLngBounds, Marker as LeafletMarker, type LeafletKeyboardEvent, type Map as LeafletMap } from "leaflet";
import { Marker, Popup, useMap, useMapEvents } from "react-leaflet";

import { groupPins, splitZoom } from "@/lib/map/cluster";
import type { LocatedPlace } from "@/lib/places/types";
import { POPUP_ROOM_BELOW } from "./map-base";
import { clusterIcon } from "./pin-icon";
import { PlaceMarker, type PlaceMarkerProps } from "./place-marker";

/** The tiles stop here (see map-base.tsx). */
const MAX_ZOOM = 19;

const rankOf = (place: LocatedPlace) => place.rank ?? Number.MAX_SAFE_INTEGER;

function toPoint(map: LeafletMap, { id, lat, lng }: LocatedPlace, zoom: number) {
  const { x, y } = map.project([lat, lng], zoom);
  return { id, x, y };
}

type Props = Pick<PlaceMarkerProps, "onSelect" | "onDeselect" | "onHighlight"> & {
  places: LocatedPlace[];
  editable: boolean;
  selectedId: string | null;
  highlightedId: string | null;
  request: { id: string } | null;
  /** Picked from the list of places that share one spot. */
  onChoose?: (id: string) => void;
};

/**
 * Every pin, with crowded ones drawn as a cluster. The #1 and the selected
 * place always keep their own pin.
 */
export function PinLayer({
  places,
  editable,
  selectedId,
  highlightedId,
  request,
  onSelect,
  onDeselect,
  onHighlight,
  onChoose,
}: Props) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  // A selected place stays out of its cluster after its popup closes, until
  // the next zoom: its pin may have focus, and shouldn't vanish on Escape.
  const [keptId, setKeptId] = useState(selectedId);
  if (selectedId && selectedId !== keptId) setKeptId(selectedId);

  useMapEvents({
    zoomend: () => {
      setZoom(map.getZoom());
      setKeptId(null);
    },
  });

  const byId = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  const groups = useMemo(() => {
    // Best ranked first: clusters sit on their best place, and a fixed order
    // means the same places always group the same way.
    const points = [...places]
      .sort((a, b) => rankOf(a) - rankOf(b) || a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1))
      .map((p) => toPoint(map, p, zoom));
    const solo = new Set(places.filter((p) => p.rank === 1).map((p) => p.id));
    let result = groupPins(points, solo);
    if (keptId && result.some((g) => g.ids.length > 1 && g.ids.includes(keptId))) {
      result = groupPins(points, solo.add(keptId));
    }
    return result;
  }, [map, places, zoom, keptId]);

  // Regrouping replaces pins, so focus follows the place: the first one in an
  // opened cluster, or whichever pin had focus as the groups changed.
  const focusNext = useRef<string | null>(null);
  const hadFocus = useRef<string | null>(null);
  // Layout effects run before Leaflet's markers are swapped (passive effects).
  useLayoutEffect(() => {
    const active = document.activeElement;
    hadFocus.current = (active instanceof HTMLElement && active.dataset.pin) || null;
  }, [groups]);
  useEffect(() => {
    const dropped = document.activeElement === document.body ? hadFocus.current : null;
    const id = focusNext.current ?? dropped;
    const group = id && groups.find((g) => g.ids.includes(id));
    if (!group) return;
    const place = byId.get(id);
    // Leaflet pans to a focused pin: don't drag the map back to one left behind.
    if (!focusNext.current && place && !map.getBounds().contains([place.lat, place.lng])) return;
    focusNext.current = null;
    map.getPane("markerPane")?.querySelector<HTMLElement>(`[data-pin="${CSS.escape(group.ids[0])}"]`)?.focus();
  }, [groups, byId, map]);

  // Leaflet only closes popups on Escape while the map itself has focus, not a
  // pin or a button inside the popup.
  useEffect(() => {
    const container = map.getContainer();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      map.eachLayer((layer) => {
        if (!(layer instanceof LeafletMarker) || !layer.isPopupOpen()) return;
        layer.closePopup();
        layer.getElement()?.focus();
      });
    };
    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, [map]);

  const open = useCallback(
    (members: LocatedPlace[], toZoom: number, byKeyboard: boolean) => {
      if (byKeyboard) focusNext.current = members[0].id;
      const bounds = latLngBounds(members.map((p) => [p.lat, p.lng]));
      const target = Math.max(toZoom, Math.min(map.getBoundsZoom(bounds.pad(0.25)), 17));
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) map.setView(bounds.getCenter(), target, { animate: false });
      else map.flyTo(bounds.getCenter(), target, { duration: 0.6 });
    },
    [map],
  );

  const choose = useCallback(
    (id: string) => {
      focusNext.current = id;
      onChoose?.(id);
    },
    [onChoose],
  );

  return groups.map((group) => {
    const at = group.moved ? map.unproject([group.x, group.y], zoom) : null;
    if (group.ids.length > 1) {
      const members = group.ids.map((id) => byId.get(id)!);
      return (
        <ClusterMarker
          // A new marker when the members change, so a list never shows under
          // a cluster it no longer belongs to.
          key={`cluster:${group.ids.join()}`}
          members={members}
          lat={at?.lat ?? members[0].lat}
          lng={at?.lng ?? members[0].lng}
          zoom={zoom}
          active={group.ids.some((id) => id === highlightedId || id === selectedId)}
          onOpen={open}
          onChoose={choose}
        />
      );
    }
    const place = byId.get(group.ids[0])!;
    return (
      <PlaceMarker
        key={place.id}
        place={place}
        lat={at?.lat ?? place.lat}
        lng={at?.lng ?? place.lng}
        editable={editable}
        active={place.id === selectedId || place.id === highlightedId}
        request={request?.id === place.id ? request : null}
        onSelect={onSelect}
        onDeselect={onDeselect}
        onHighlight={onHighlight}
      />
    );
  });
}

type ClusterMarkerProps = {
  members: LocatedPlace[];
  lat: number;
  lng: number;
  zoom: number;
  active: boolean;
  onOpen: (members: LocatedPlace[], toZoom: number, byKeyboard: boolean) => void;
  onChoose: (id: string) => void;
};

const ClusterMarker = memo(
  function ClusterMarker({ members, lat, lng, zoom, active, onOpen, onChoose }: ClusterMarkerProps) {
    const map = useMap();
    const markerRef = useRef<LeafletMarker>(null);
    const been = members.filter((p) => p.status === "been").length;
    const want = members.length - been;
    const icon = useMemo(() => clusterIcon(been, want), [been, want]);

    // Null when zooming can't help: the popup then lists the places instead.
    const toZoom = useMemo(
      () =>
        splitZoom((z) => members.map((p) => toPoint(map, p, z)), zoom, MAX_ZOOM),
      [map, members, zoom],
    );

    const kinds = [been > 0 && `${been} been`, want > 0 && `${want} want to try`].filter(Boolean).join(", ");
    const label = `${members.length} places around ${members[0].name}: ${kinds}. ${
      toZoom === null ? "Show the list" : "Zoom in to see them"
    }`;
    const firstId = members[0].id;

    // setIcon() swaps in a new element, so re-apply these with the icon.
    useEffect(() => {
      const el = markerRef.current?.getElement();
      if (!el) return;
      el.setAttribute("aria-label", label);
      el.dataset.pin = firstId;
    }, [icon, label, firstId]);

    useEffect(() => {
      markerRef.current?.getElement()?.classList.toggle("tm-pin-box--active", active);
    }, [icon, active]);

    const position = useMemo<[number, number]>(() => [lat, lng], [lat, lng]);
    const eventHandlers = useMemo(
      () => ({
        // Leaflet's popup handles the click when there is one.
        click: () => {
          if (toZoom !== null) onOpen(members, toZoom, false);
        },
        keydown: ({ originalEvent: e }: LeafletKeyboardEvent) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          // Also stops the keypress, which would land on whatever gets focus next.
          e.preventDefault();
          if (toZoom !== null) onOpen(members, toZoom, true);
          else markerRef.current?.openPopup();
        },
      }),
      [members, toZoom, onOpen],
    );

    return (
      <Marker
        ref={markerRef}
        position={position}
        icon={icon}
        keyboard
        zIndexOffset={active ? 5000 : 500}
        eventHandlers={eventHandlers}
      >
        {toZoom === null && (
          <Popup minWidth={200} autoPanPaddingBottomRight={POPUP_ROOM_BELOW}>
            <p className="m-0! font-display text-base font-semibold text-text-primary">
              {members.length} places here
            </p>
            <ul role="list" className="mt-2 grid max-h-48 gap-1 overflow-y-auto">
              {members.map((place) => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={(e) => {
                      // This button is about to go. Leaflet would then take the
                      // click for one on the map, and close the place's popup.
                      e.stopPropagation();
                      onChoose(place.id);
                    }}
                    className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm font-semibold text-text-primary hover:bg-bg-tertiary pointer-coarse:min-h-11"
                  >
                    <span className="min-w-0 flex-1 wrap-break-word">{place.name}</span>
                    <span className="shrink-0 font-normal text-text-secondary">
                      {place.rank !== null ? `#${place.rank}` : place.status === "been" ? "Been" : "Want to try"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Popup>
        )}
      </Marker>
    );
  },
  // `members` is a new array on every render: compare what's in it.
  (a, b) =>
    a.lat === b.lat &&
    a.lng === b.lng &&
    a.zoom === b.zoom &&
    a.active === b.active &&
    a.onOpen === b.onOpen &&
    a.onChoose === b.onChoose &&
    a.members.length === b.members.length &&
    a.members.every((p, i) => p === b.members[i]),
);
