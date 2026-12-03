"use client";

import { useEffect } from "react";
import { TileLayer, useMap } from "react-leaflet";

// Standard OpenStreetMap raster tiles: keyless, free with attribution
// (CARTO basemaps now require an API key). map.css softens them toward a
// warm, low-saturation look and gives dark mode an inverted treatment.
const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function BaseTiles() {
  return <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />;
}

/** For maps inside a just-opened dialog: recompute the size once visible. */
export function ResizeOnOpen() {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 50);
    return () => window.clearTimeout(id);
  }, [map]);
  return null;
}
