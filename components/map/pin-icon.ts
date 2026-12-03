import { divIcon, type DivIcon } from "leaflet";
import type { Place } from "@/lib/places/types";

/*
 * Teardrop pins from the Grove brand kit. The outer box is 44×48 so the
 * tap target meets the 44px minimum; the 30px pin sits inside it and its
 * tip lands on the anchor point. Visual content is aria-hidden: the
 * marker element itself carries the accessible name (see place-map.tsx).
 */
const ICON_SIZE: [number, number] = [44, 48];
const ICON_ANCHOR: [number, number] = [22, 40];
const POPUP_ANCHOR: [number, number] = [0, -36];

const STAR_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">' +
  '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';

export function placePinIcon(place: Place): DivIcon {
  const been = place.status === "been";
  const isTop = place.rank === 1;

  const variant = been ? "tm-pin--ranked" : "tm-pin--want";
  const top = isTop ? " tm-pin--top" : "";
  // Been but not placed yet: green pin with a small dot instead of a numeral.
  const glyph =
    place.rank !== null
      ? `<span class="tm-pin__rank">${place.rank}</span>`
      : been
        ? '<span class="tm-pin__dot"></span>'
        : STAR_SVG;

  return divIcon({
    className: "tm-pin-box",
    html: `<span class="tm-pin ${variant}${top}" aria-hidden="true"><span class="tm-pin__glyph">${glyph}</span></span>`,
    iconSize: ICON_SIZE,
    iconAnchor: ICON_ANCHOR,
    popupAnchor: POPUP_ANCHOR,
  });
}

/** A count inside a ring that shows the been / want-to-try split. */
export function clusterIcon(been: number, want: number): DivIcon {
  const share = Math.round((been / (been + want)) * 100);
  return divIcon({
    className: "tm-pin-box",
    html: `<span class="tm-cluster" style="--been:${share}%" aria-hidden="true"><span class="tm-cluster__count">${been + want}</span></span>`,
    iconSize: ICON_SIZE,
    iconAnchor: ICON_ANCHOR,
    popupAnchor: POPUP_ANCHOR,
  });
}
