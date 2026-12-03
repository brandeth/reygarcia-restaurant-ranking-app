"use client";

import "leaflet/dist/leaflet.css";
import "./map.css";

import { Fragment, memo, useEffect, useMemo, useRef } from "react";
import { latLngBounds, type LatLngBoundsExpression, type Marker as LeafletMarker } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap, ZoomControl } from "react-leaflet";

import { placeAccessibleName, priceLabel, priceSymbols } from "@/lib/places/format";
import { hasLocation, type LatLng, type LocatedPlace, type Place } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { useRemountOnReveal } from "@/lib/use-remount-on-reveal";
import { placePinIcon } from "./pin-icon";
import { PlacePopupActions } from "./place-popup-actions";

// Standard OpenStreetMap raster tiles: keyless, free with attribution
// (CARTO basemaps now require an API key). map.css softens them toward a
// warm, low-saturation look and gives dark mode an inverted treatment.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export type PlaceMapProps = {
  places: Place[];
  /** Used when there are no places to fit. */
  fallbackCenter: LatLng;
  fallbackZoom: number;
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
};

/** Close enough to separate neighbours without losing the area around them. */
const FOCUS_ZOOM = 15;

export default function PlaceMap({
  places,
  fallbackCenter,
  fallbackZoom,
  editable = false,
  className,
  selectedId = null,
  highlightedId = null,
  request = null,
  onSelect,
  onDeselect,
  onHighlight,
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
        boundsOptions={{ padding: [48, 48], maxZoom: 15 }}
        center={bounds ? undefined : [fallbackCenter.lat, fallbackCenter.lng]}
        zoom={bounds ? undefined : fallbackZoom}
        scrollWheelZoom
        zoomControl={false}
      >
        <ZoomControl position="bottomleft" />
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />

        {located.map((place) => (
          <PlaceMarker
            key={place.id}
            place={place}
            editable={editable}
            active={place.id === selectedId || place.id === highlightedId}
            request={request?.id === place.id ? request : null}
            onSelect={onSelect}
            onDeselect={onDeselect}
            onHighlight={onHighlight}
          />
        ))}
      </MapContainer>
    </div>
  );
}

type PlaceMarkerProps = Pick<PlaceMapProps, "request" | "onSelect" | "onDeselect" | "onHighlight"> & {
  place: LocatedPlace;
  editable: boolean;
  /** Selected, or its list row is hovered / focused. */
  active: boolean;
};

// Memoised: hovering a row should touch one or two markers, not all of them.
const PlaceMarker = memo(function PlaceMarker({
  place,
  editable,
  active,
  request,
  onSelect,
  onDeselect,
  onHighlight,
}: PlaceMarkerProps) {
  const map = useMap();
  const markerRef = useRef<LeafletMarker>(null);
  const label = placeAccessibleName(place);
  // Rebuild the icon only when what it shows changes.
  const icon = useMemo(() => placePinIcon(place), [place.status, place.rank]); // eslint-disable-line react-hooks/exhaustive-deps

  // setIcon() swaps in a new element, so re-apply the accessible name
  // whenever the icon or the label changes (not just when first added).
  useEffect(() => {
    markerRef.current?.getElement()?.setAttribute("aria-label", label);
  }, [icon, label]);

  useEffect(() => {
    markerRef.current?.getElement()?.classList.toggle("tm-pin-box--active", active);
  }, [icon, active]);

  // Pin hover / focus → highlight the row. Mouse only: touch has no "leave".
  useEffect(() => {
    const el = markerRef.current?.getElement();
    if (!el || !onHighlight) return;
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && onHighlight(place.id);
    const leave = (e: PointerEvent) => e.pointerType === "mouse" && onHighlight(null);
    const focus = () => onHighlight(place.id);
    const blur = () => onHighlight(null);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", blur);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focus", focus);
      el.removeEventListener("blur", blur);
    };
  }, [icon, onHighlight, place.id]);

  // Row → map: fly to the pin and open its popup.
  const { lat, lng } = place;
  useEffect(() => {
    const marker = markerRef.current;
    const popup = marker?.getPopup();
    if (!request || !marker || !popup) return;

    // The popup's own auto-pan would cancel the flight, so it waits for the end.
    popup.options.autoPan = false;
    const onArrive = () => {
      popup.options.autoPan = true;
      if (popup.isOpen()) popup.update();
    };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = Math.max(map.getZoom(), FOCUS_ZOOM);
    // Aim above the pin so the popup has room over it.
    const target = map.unproject(map.project([lat, lng], zoom).subtract([0, 60]), zoom);
    if (reduceMotion) map.setView(target, zoom, { animate: false });
    else map.flyTo(target, zoom, { duration: 0.6 });
    map.once("moveend", onArrive);
    marker.openPopup();
    if (reduceMotion) onArrive();

    return () => {
      map.off("moveend", onArrive);
      popup.options.autoPan = true;
    };
  }, [request, map, lat, lng]);

  const eventHandlers = useMemo(
    () => ({
      // popupopen rather than click: it also covers opening with Enter.
      popupopen: () => onSelect?.(place.id),
      popupclose: () => onDeselect?.(place.id),
    }),
    [onSelect, onDeselect, place.id],
  );

  return (
    <Marker
      ref={markerRef}
      position={[place.lat, place.lng]}
      icon={icon}
      keyboard
      // Ranked pins sit above want-to-try; #1 above everything.
      zIndexOffset={(active ? 5000 : 0) + (place.rank ? 1000 - place.rank : 0)}
      eventHandlers={eventHandlers}
    >
      <Popup>
        <PlaceSummary place={place} />
        {editable && <PlacePopupActions place={place} />}
      </Popup>
    </Marker>
  );
});

/** Joins the non-empty parts with " · " (optional fields may be blank). */
function Dotted({ parts }: { parts: React.ReactNode[] }) {
  const shown = parts.filter((p) => p !== "" && p !== null && p !== undefined && p !== false);
  return shown.map((part, i) => (
    <Fragment key={i}>
      {i > 0 && " · "}
      {part}
    </Fragment>
  ));
}

function PlaceSummary({ place }: { place: Place }) {
  const price = priceSymbols(place.priceLevel);
  const status =
    place.status === "want" ? "Want to try" : place.rank === null ? "Been, not ranked yet" : null;
  return (
    <div className="grid gap-1">
      <p className="m-0! font-display text-base font-semibold text-text-primary">
        {place.rank !== null && <span>#{place.rank} · </span>}
        {place.name}
      </p>
      <p className="m-0! text-text-secondary">
        <Dotted parts={[place.cuisine, place.specialty]} />
      </p>
      <p className="m-0! text-text-secondary">
        <Dotted
          parts={[
            place.area,
            price && <span aria-label={priceLabel(place.priceLevel) ?? undefined}>{price}</span>,
            status,
          ]}
        />
      </p>
    </div>
  );
}
