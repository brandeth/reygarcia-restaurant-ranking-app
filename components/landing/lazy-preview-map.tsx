"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type { PreviewMapProps } from "./preview-map";

const PreviewMap = dynamic(() => import("./preview-map"), { ssr: false });

/**
 * Loads Leaflet and the tiles only once the map is about to scroll into view,
 * so the landing page's first render never waits on them. Until then, the
 * drawn map underneath (rendered on the server) stands in.
 */
export function LazyPreviewMap(props: PreviewMapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    // isolate: Leaflet's panes and controls stack up to z-index 1000; keep them under the overlays drawn on top.
    <div ref={ref} className="absolute inset-0 isolate">
      {near && <PreviewMap {...props} />}
    </div>
  );
}
