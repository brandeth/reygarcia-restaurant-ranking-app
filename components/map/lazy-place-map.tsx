"use client";

import dynamic from "next/dynamic";
import type { PlaceMapProps } from "./place-map";

/**
 * Leaflet touches `window`, and the map is heavy, so it loads client-only
 * and never blocks first render. The skeleton holds the frame to avoid
 * layout shift while the bundle and tiles arrive.
 */
const PlaceMap = dynamic(() => import("./place-map"), {
  ssr: false,
  loading: () => <MapSkeleton />,
});

export function LazyPlaceMap(props: PlaceMapProps) {
  return <PlaceMap {...props} />;
}

function MapSkeleton() {
  return (
    <div
      role="status"
      className="size-full bg-bg-secondary motion-safe:animate-pulse"
    >
      <span className="sr-only">Loading map…</span>
    </div>
  );
}
