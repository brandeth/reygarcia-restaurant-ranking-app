"use client";

import dynamic from "next/dynamic";

/** Client-only, like every Leaflet map. The caller sets the frame's size. */
export const LazyMiniMap = dynamic(() => import("./mini-map"), {
  ssr: false,
  loading: () => (
    <div role="status" className="size-full bg-bg-secondary motion-safe:animate-pulse">
      <span className="sr-only">Loading map…</span>
    </div>
  ),
});
