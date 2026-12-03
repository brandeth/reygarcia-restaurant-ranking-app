"use client";

import { Fragment, memo, useEffect, useMemo, useRef } from "react";
import type { Marker as LeafletMarker } from "leaflet";
import { Marker, Popup, useMap } from "react-leaflet";

import { placeAccessibleName, priceLabel, priceSymbols } from "@/lib/places/format";
import type { LocatedPlace, Place } from "@/lib/places/types";
import { POPUP_ROOM_BELOW } from "./map-base";
import { placePinIcon } from "./pin-icon";
import { PlacePopupActions } from "./place-popup-actions";

/** Close enough to separate neighbours without losing the area around them. */
const FOCUS_ZOOM = 15;

export type PlaceMarkerProps = {
  place: LocatedPlace;
  /** Where the pin is drawn: usually the place, sometimes nudged clear of #1. */
  lat: number;
  lng: number;
  request: { id: string } | null;
  onSelect?: (id: string) => void;
  onDeselect?: (id: string) => void;
  onHighlight?: (id: string | null) => void;
  editable: boolean;
  /** Selected, or its list row is hovered / focused. */
  active: boolean;
};

// Memoised: hovering a row should touch one or two markers, not all of them.
export const PlaceMarker = memo(function PlaceMarker({
  place,
  lat,
  lng,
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
    const el = markerRef.current?.getElement();
    if (!el) return;
    el.setAttribute("aria-label", label);
    el.dataset.pin = place.id; // So the layer can find it to focus it.
  }, [icon, label, place.id]);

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
  const { lat: placeLat, lng: placeLng } = place;
  useEffect(() => {
    const marker = markerRef.current;
    const popup = marker?.getPopup();
    if (!request || !marker || !popup) return;

    // The list sheet may have just resized the map: aim with its new size.
    map.invalidateSize();
    // The popup's own auto-pan would cancel the flight, so it waits for the end.
    popup.options.autoPan = false;
    const onArrive = () => {
      popup.options.autoPan = true;
      if (popup.isOpen()) popup.update();
    };
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const zoom = Math.max(map.getZoom(), FOCUS_ZOOM);
    // Aim above the pin so the popup has room over it.
    const target = map.unproject(map.project([placeLat, placeLng], zoom).subtract([0, 60]), zoom);
    if (reduceMotion) map.setView(target, zoom, { animate: false });
    else map.flyTo(target, zoom, { duration: 0.6 });
    map.once("moveend", onArrive);
    marker.openPopup();
    if (reduceMotion) onArrive();

    return () => {
      map.off("moveend", onArrive);
      popup.options.autoPan = true;
    };
  }, [request, map, placeLat, placeLng]);

  const position = useMemo<[number, number]>(() => [lat, lng], [lat, lng]);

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
      position={position}
      icon={icon}
      keyboard
      // Ranked pins sit above want-to-try; #1 above everything.
      zIndexOffset={(active ? 5000 : 0) + (place.rank ? 1000 - place.rank : 0)}
      eventHandlers={eventHandlers}
    >
      {/* Wide enough for the three actions on one line. */}
      <Popup minWidth={editable ? 240 : 50} autoPanPaddingBottomRight={POPUP_ROOM_BELOW}>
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
