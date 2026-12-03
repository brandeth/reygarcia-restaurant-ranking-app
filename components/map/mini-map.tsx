"use client";

import "leaflet/dist/leaflet.css";
import "./map.css";

import { useMemo } from "react";
import { MapContainer, Marker } from "react-leaflet";

import type { LocatedPlace } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { useRemountOnReveal } from "@/lib/use-remount-on-reveal";
import { BaseTiles, ResizeOnOpen } from "./map-base";
import { placePinIcon } from "./pin-icon";

/**
 * A still picture of where a place is. It doesn't pan or zoom, so it can't
 * trap scrolling inside the sheet; the real map is right behind it.
 */
export default function MiniMap({ place }: { place: LocatedPlace }) {
  const scheme = useColorScheme();
  const mapKey = useRemountOnReveal();
  const icon = useMemo(() => placePinIcon(place), [place]);

  return (
    <div className={`size-full ${scheme === "dark" ? "tm-map--dark" : ""}`}>
      <MapContainer
        // The view is only read on creation, so a moved place needs a new map.
        key={`${mapKey}:${place.lat},${place.lng}`}
        className="tm-map size-full"
        center={[place.lat, place.lng]}
        zoom={15}
        zoomControl={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        scrollWheelZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <BaseTiles />
        <ResizeOnOpen />
        <Marker position={[place.lat, place.lng]} icon={icon} interactive={false} keyboard={false} />
      </MapContainer>
    </div>
  );
}
