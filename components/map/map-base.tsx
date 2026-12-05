"use client";

import { useEffect } from "react";
import { Popup } from "leaflet";
import { TileLayer, useMap } from "react-leaflet";
import { TILE_ORIGIN } from "./tile-origin";

// Standard OpenStreetMap raster tiles: keyless, free with attribution
// (CARTO basemaps now require an API key). map.css softens them toward a
// warm, low-saturation look and gives dark mode an inverted treatment.
export const TILE_URL = `${TILE_ORIGIN}/{z}/{x}/{y}.png`;

const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function BaseTiles() {
  return <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />;
}

/**
 * Opening a popup also leaves room for its pin below it, clear of the
 * attribution and the phone's list sheet.
 */
export const POPUP_ROOM_BELOW: [number, number] = [8, 64];

/** Leaflet only notices the window resizing, not its own box. */
export function ResizeWithContainer() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === 0) return; // Hidden, not resized.
      map.invalidateSize();
      // A smaller map may have cut off the open popup: update() pans to it.
      map.eachLayer((layer) => {
        if (layer instanceof Popup) layer.update();
      });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map]);
  return null;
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
