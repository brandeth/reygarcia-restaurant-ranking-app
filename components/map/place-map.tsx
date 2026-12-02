"use client";

import "leaflet/dist/leaflet.css";
import "./map.css";

import { Fragment, useEffect, useMemo, useRef } from "react";
import { latLngBounds, type LatLngBoundsExpression, type Marker as LeafletMarker } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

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
};

export default function PlaceMap({
  places,
  fallbackCenter,
  fallbackZoom,
  editable = false,
  className,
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
      >
        <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />

        {located.map((place) => (
          <PlaceMarker key={place.id} place={place} editable={editable} />
        ))}
      </MapContainer>
    </div>
  );
}

function PlaceMarker({ place, editable }: { place: LocatedPlace; editable: boolean }) {
  const markerRef = useRef<LeafletMarker>(null);
  const label = placeAccessibleName(place);
  // Rebuild the icon only when what it shows changes.
  const icon = useMemo(() => placePinIcon(place), [place.status, place.rank]); // eslint-disable-line react-hooks/exhaustive-deps

  // setIcon() swaps in a new element, so re-apply the accessible name
  // whenever the icon or the label changes (not just when first added).
  useEffect(() => {
    markerRef.current?.getElement()?.setAttribute("aria-label", label);
  }, [icon, label]);

  return (
    <Marker
      ref={markerRef}
      position={[place.lat, place.lng]}
      icon={icon}
      keyboard
      // Ranked pins sit above want-to-try; #1 above everything.
      zIndexOffset={place.rank ? 1000 - place.rank : 0}
      eventHandlers={{
        add: (event) => event.target.getElement()?.setAttribute("aria-label", label),
      }}
    >
      <Popup>
        <PlaceSummary place={place} />
        {editable && <PlacePopupActions place={place} />}
      </Popup>
    </Marker>
  );
}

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
      <p className="m-0! text-text-tertiary">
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
