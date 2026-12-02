"use client";

import "leaflet/dist/leaflet.css";
import "./map.css";

import { useMemo } from "react";
import { latLngBounds, type LatLngBoundsExpression } from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

import { placeAccessibleName, priceLabel, priceSymbols } from "@/lib/places/format";
import { hasLocation, type LatLng, type Place } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { placePinIcon } from "./pin-icon";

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
  className?: string;
};

export default function PlaceMap({
  places,
  fallbackCenter,
  fallbackZoom,
  className,
}: PlaceMapProps) {
  const scheme = useColorScheme();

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
          <Marker
            key={place.id}
            position={[place.lat, place.lng]}
            icon={placePinIcon(place)}
            keyboard
            // Ranked pins sit above want-to-try; #1 above everything.
            zIndexOffset={place.rank ? 1000 - place.rank : 0}
            eventHandlers={{
              add: (event) => {
                event.target.getElement()?.setAttribute("aria-label", placeAccessibleName(place));
              },
            }}
          >
            <Popup>
              <PlaceSummary place={place} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function PlaceSummary({ place }: { place: Place }) {
  const price = priceSymbols(place.priceLevel);
  return (
    <div className="grid gap-1">
      <p className="m-0! font-display text-base font-semibold text-text-primary">
        {place.rank !== null && <span>#{place.rank} · </span>}
        {place.name}
      </p>
      <p className="m-0! text-text-secondary">
        {place.cuisine} · {place.specialty}
      </p>
      <p className="m-0! text-text-tertiary">
        {place.area}
        {price && (
          <>
            {" · "}
            <span aria-label={priceLabel(place.priceLevel) ?? undefined}>{price}</span>
          </>
        )}
        {place.status === "want" && " · Want to try"}
      </p>
    </div>
  );
}
