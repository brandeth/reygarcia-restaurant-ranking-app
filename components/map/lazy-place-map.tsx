"use client";

import dynamic from "next/dynamic";
import { preconnect } from "react-dom";
import { MapStandIn } from "./map-stand-in";
import { TILE_ORIGIN } from "./tile-origin";
import type { PlaceMapProps } from "./place-map";

/**
 * Leaflet touches `window`, and the map is heavy, so it loads client-only
 * and never blocks first render. Until it arrives, a drawing of the same
 * places (rendered on the server) holds the frame.
 */
const PlaceMap = dynamic(() => import("./place-map"), {
  ssr: false,
  loading: () => (
    <p role="status" className="sr-only">
      Loading map…
    </p>
  ),
});

/** The same cell for both, so the map lands exactly over its stand-in. */
const LAYER = "col-start-1 row-start-1 size-full min-h-0 min-w-0";

export function LazyPlaceMap({ className = "", ...props }: PlaceMapProps) {
  // Rendered on the server too, so the hint lands in the first HTML and the
  // tile server's connection is open by the time Leaflet asks for tiles.
  preconnect(TILE_ORIGIN);
  return (
    <div className={`grid grid-cols-1 grid-rows-1 ${className}`}>
      <MapStandIn
        places={props.places}
        fallbackCenter={props.fallbackCenter}
        fallbackZoom={props.fallbackZoom}
        className={LAYER}
      />
      <PlaceMap {...props} className={LAYER} />
    </div>
  );
}
