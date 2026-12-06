import { useMemo } from "react";

import { STAND_IN_PALETTES, standInSvg, svgDataUri } from "@/lib/map/stand-in";
import { hasLocation, type LatLng, type Place } from "@/lib/places/types";

type Props = {
  places: Place[];
  fallbackCenter: LatLng;
  fallbackZoom: number;
  className?: string;
};

/**
 * The drawn map that sits under the real one (lib/map/stand-in.ts). It comes
 * with the HTML, so it shows before Leaflet loads; the map's own background
 * covers it once it does. One picture per scheme, because an <img> can't
 * follow the page's colours: globals.css shows the right one (`.tm-stand-in`).
 */
export function MapStandIn({ places, fallbackCenter, fallbackZoom, className = "" }: Props) {
  const [light, dark] = useMemo(() => {
    const located = places.filter(hasLocation).map(({ id, name, lat, lng, status, rank }) => ({
      id,
      name,
      lat,
      lng,
      status,
      rank,
    }));
    const fallback = { ...fallbackCenter, zoom: fallbackZoom };
    return [STAND_IN_PALETTES.light, STAND_IN_PALETTES.dark].map((palette) =>
      svgDataUri(standInSvg(located, fallback, palette)),
    );
  }, [places, fallbackCenter, fallbackZoom]);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG data URI: nothing for next/image to optimise. */}
      <img src={light} alt="" aria-hidden="true" className={`tm-stand-in tm-stand-in--light ${className}`} />
      {/* eslint-disable-next-line @next/next/no-img-element -- as above. */}
      <img src={dark} alt="" aria-hidden="true" className={`tm-stand-in tm-stand-in--dark ${className}`} />
    </>
  );
}
