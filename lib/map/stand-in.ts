/*
 * A drawn stand-in for the map: the places as pins over a sketch of streets,
 * parks and the Thames, framed roughly the way the real map frames them. It
 * arrives with the page's HTML as an <img>, so phones see a map straight away
 * instead of an empty box while Leaflet and the first tiles load (and that
 * paint, not a tile, is the page's largest one).
 *
 * Pure: the same places always give the same markup, on the server and in
 * the browser, so hydration matches.
 */

import { groupPins } from "./cluster";
import { PARKS, THAMES } from "./london";

export type StandInPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  status: "been" | "want";
  rank: number | null;
};

export type StandInPalette = {
  ground: string;
  street: string;
  park: string;
  river: string;
  been: string;
  want: string;
  /** Pin outlines and the inside of clusters. */
  ring: string;
  onBeen: string;
  onWant: string;
  text: string;
};

/*
 * An <img> can't read the page's CSS variables, so these copy the Grove
 * tokens (app/styles/tokens.css) the real map uses: ground = bg-secondary,
 * street = border, park = primary-subtle, river = cuisine-seafood,
 * been = primary, want = highlight, ring = surface.
 */
export const STAND_IN_PALETTES = {
  light: {
    ground: "oklch(0.958 0.013 145)",
    street: "oklch(0.893 0.013 145)",
    park: "oklch(0.940 0.030 150)",
    river: "oklch(0.875 0.078 200)",
    been: "oklch(0.520 0.098 150)",
    want: "oklch(0.780 0.120 80)",
    ring: "oklch(0.995 0.005 145)",
    onBeen: "oklch(0.988 0.012 150)",
    onWant: "oklch(0.262 0.024 155)",
    text: "oklch(0.262 0.024 155)",
  },
  dark: {
    ground: "oklch(0.240 0.014 150)",
    street: "oklch(0.345 0.018 150)",
    park: "oklch(0.320 0.045 150)",
    river: "oklch(0.470 0.055 200)",
    been: "oklch(0.680 0.110 150)",
    want: "oklch(0.800 0.115 82)",
    ring: "oklch(0.258 0.014 150)",
    onBeen: "oklch(0.185 0.012 150)",
    onWant: "oklch(0.262 0.024 155)",
    text: "oklch(0.930 0.012 145)",
  },
} satisfies Record<"light" | "dark", StandInPalette>;

/** Drawn in Web Mercator pixels at this zoom (about the scale of a city). */
const ZOOM = 12;
const WORLD = 256 * 2 ** ZOOM;

function toPixel(lat: number, lng: number) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * WORLD,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * WORLD,
  };
}

/** Roughly how many screen pixels the map's longer side has: sizes pins to match. */
const BOX = 700;
/** Never frame less than this (one place, or a few next door). */
const MIN_SPAN = 360;

const n = (value: number) => value.toFixed(1);

/** The part of the world to show: every pin with room around it, as the map's fitBounds does. */
function frame(points: { x: number; y: number }[], fallback: { lat: number; lng: number; zoom: number }) {
  if (points.length === 0) {
    const { x, y } = toPixel(fallback.lat, fallback.lng);
    const scale = 2 ** (ZOOM - fallback.zoom);
    return { x: x - (BOX / 2) * scale, y: y - (BOX / 2) * scale, w: BOX * scale, h: BOX * scale };
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const w = Math.max(maxX - minX, MIN_SPAN);
  const h = Math.max(maxY - minY, MIN_SPAN);
  // Pins point down at their spot, so the top needs room for the pin itself.
  const pad = Math.max(w, h) * 0.08;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  return { x: cx - w / 2 - pad, y: cy - h / 2 - pad * 2, w: w + pad * 2, h: h + pad * 3 };
}

const PIN = "M0 0C-3 -6 -12 -12 -12 -22A12 12 0 1 1 12 -22C12 -12 3 -6 0 0Z";

function pins(places: StandInPlace[], s: number, c: StandInPalette): string {
  const byId = new Map(places.map((p) => [p.id, p]));
  // The app's rule: best ranked first, and the #1 keeps its own pin.
  const points = [...places]
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.name.localeCompare(b.name))
    .map((p) => ({ id: p.id, ...toPixel(p.lat, p.lng) }));
  const top = new Set(places.filter((p) => p.rank === 1).map((p) => p.id));
  const groups = groupPins(points, top, 30 * s);
  const font = `font-family='Georgia,serif' font-size='13' font-weight='600' text-anchor='middle'`;

  // Solo pins last, so the #1 sits on top.
  return [...groups]
    .reverse()
    .map((group) => {
      const members = group.ids.map((id) => byId.get(id)!);
      const at = `translate(${n(group.x)} ${n(group.y)}) scale(${s.toFixed(3)})`;

      if (members.length > 1) {
        const been = members.filter((p) => p.status === "been").length;
        const ring = 2 * Math.PI * 13;
        return (
          `<g transform='${at}'><circle r='16' fill='${c.ring}'/>` +
          `<circle r='13' fill='none' stroke-width='4' stroke='${c.want}'/>` +
          `<circle r='13' fill='none' stroke-width='4' stroke='${c.been}' stroke-dasharray='${n((ring * been) / members.length)} ${n(ring)}' transform='rotate(-90)'/>` +
          `<text y='4.5' ${font} fill='${c.text}'>${members.length}</text></g>`
        );
      }

      const place = members[0];
      const been = place.status === "been";
      const isTop = place.rank === 1;
      const glyph =
        place.rank !== null
          ? `<text y='-17.5' ${font} fill='${c.onBeen}'>${place.rank}</text>`
          : been
            ? `<circle cy='-22' r='4' fill='${c.onBeen}'/>`
            : `<text y='-17.5' ${font} fill='${c.onWant}'>&#9733;</text>`;
      return (
        `<g transform='${at}${isTop ? " scale(1.3)" : ""}'>` +
        (isTop ? `<circle cy='-22' r='18' fill='${c.want}' opacity='0.5'/>` : "") +
        `<path d='${PIN}' stroke-width='2' stroke='${c.ring}' fill='${been ? c.been : c.want}'/>${glyph}</g>`
      );
    })
    .join("");
}

/** The stand-in as SVG markup. */
export function standInSvg(
  places: StandInPlace[],
  fallback: { lat: number; lng: number; zoom: number },
  c: StandInPalette,
): string {
  const view = frame(
    places.map((p) => toPixel(p.lat, p.lng)),
    fallback,
  );
  // Pins keep about their on-screen size whatever the area shown.
  const s = Math.max(view.w, view.h) / BOX;
  const river = THAMES.map(([lat, lng]) => {
    const { x, y } = toPixel(lat, lng);
    return `${n(x)},${n(y)}`;
  }).join(" ");
  const parks = PARKS.map(({ lat, lng, rx, ry }) => {
    const { x, y } = toPixel(lat, lng);
    return `<ellipse cx='${n(x)}' cy='${n(y)}' rx='${rx}' ry='${ry}' fill='${c.park}'/>`;
  }).join("");
  // Ground and streets reach far past the frame: a box of another shape
  // shows more around the pins, never an edge.
  const ground = `x='${n(view.x - view.w * 3)}' y='${n(view.y - view.h * 3)}' width='${n(view.w * 7)}' height='${n(view.h * 7)}'`;
  const street = 56 * s;

  return (
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${n(view.x)} ${n(view.y)} ${n(view.w)} ${n(view.h)}' preserveAspectRatio='xMidYMid meet'>` +
    `<defs><pattern id='s' width='${n(street)}' height='${n(street)}' patternUnits='userSpaceOnUse' patternTransform='rotate(-12)'>` +
    `<path d='M0 0H${n(street)}M0 0V${n(street)}' fill='none' stroke-width='${n(s)}' stroke='${c.street}'/></pattern></defs>` +
    `<rect ${ground} fill='${c.ground}'/><rect ${ground} fill='url(#s)'/>${parks}` +
    `<polyline points='${river}' fill='none' stroke-width='16' stroke-linecap='round' stroke-linejoin='round' opacity='0.7' stroke='${c.river}'/>` +
    pins(places, s, c) +
    `</svg>`
  );
}

/** Markup as an <img> src. Single-quoted attributes need only a few characters escaped. */
export function svgDataUri(svg: string): string {
  return `data:image/svg+xml,${svg.replace(/[%#<>"]|[^\x20-\x7e]/g, encodeURIComponent)}`;
}
