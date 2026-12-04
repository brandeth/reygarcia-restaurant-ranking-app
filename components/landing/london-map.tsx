import { groupPins } from "@/lib/map/cluster";
import { sampleDataset } from "@/lib/places/sample-data";
import type { Place } from "@/lib/places/types";

/*
 * The London sample drawn as a map, with no tiles or photos to load, for the
 * landing page's pictures of the app. Server-rendered and decorative.
 */

const W = 960;
const H = 540;
// True proportions at this size. Every sample pin, far-south outliers
// (Silk Road, Peckham Bazaar) included, falls inside PIN_VIEW below.
const BOUNDS = { west: -0.33, east: -0.05, north: 51.556, south: 51.458 };

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const TOP = mercatorY(BOUNDS.north);
const BOTTOM = mercatorY(BOUNDS.south);

function project(lat: number, lng: number) {
  return {
    x: ((lng - BOUNDS.west) / (BOUNDS.east - BOUNDS.west)) * W,
    y: ((TOP - mercatorY(lat)) / (TOP - BOTTOM)) * H,
  };
}

/**
 * The Thames, roughly, from Twickenham to Greenwich. It starts well west of
 * the drawing, so wide windows (which show more than the drawing) never see it end.
 */
const THAMES: [number, number][] = [
  [51.445, -0.42],
  [51.46, -0.375],
  [51.4685, -0.3405],
  [51.481, -0.32],
  [51.4875, -0.2875],
  [51.4718, -0.2687],
  [51.47, -0.255],
  [51.4884, -0.2302],
  [51.478, -0.224],
  [51.4665, -0.2165],
  [51.4745, -0.199],
  [51.4795, -0.19],
  [51.4823, -0.1675],
  [51.4846, -0.1497],
  [51.4881, -0.127],
  [51.4945, -0.1236],
  [51.5008, -0.1219],
  [51.5065, -0.1203],
  [51.5087, -0.1166],
  [51.5097, -0.1046],
  [51.5085, -0.0945],
  [51.5079, -0.0877],
  [51.5055, -0.0754],
  [51.5043, -0.06],
  [51.5075, -0.045],
  [51.5085, -0.032],
  [51.4985, -0.02],
  [51.4925, -0.012],
  [51.5005, 0.005],
  [51.507, 0.03],
  [51.5, 0.07],
];

/** Hyde Park and Regent's Park, as soft blobs: enough to say "London". */
const PARKS: { lat: number; lng: number; rx: number; ry: number }[] = [
  { lat: 51.5073, lng: -0.1657, rx: 58, ry: 24 },
  { lat: 51.5313, lng: -0.157, rx: 34, ry: 30 },
];

const located = (p: Place): p is Place & { lat: number; lng: number } => p.lat !== null && p.lng !== null;

const PIN = "M0 0C-3 -6 -12 -12 -12 -22A12 12 0 1 1 12 -22C12 -12 3 -6 0 0Z";

function Pins() {
  const places = sampleDataset.places.filter(located);
  const byId = new Map(places.map((p) => [p.id, p]));
  // Same rule as the app: best ranked first, and the #1 keeps its own pin.
  const points = [...places]
    .sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999) || a.name.localeCompare(b.name))
    .map((p) => ({ id: p.id, ...project(p.lat, p.lng) }));
  const top = new Set(places.filter((p) => p.rank === 1).map((p) => p.id));
  const groups = groupPins(points, top, 30);

  // Solo pins last, so the #1 sits on top.
  return [...groups].reverse().map((group) => {
    const members = group.ids.map((id) => byId.get(id)!);
    const transform = `translate(${group.x.toFixed(1)} ${group.y.toFixed(1)})`;

    if (members.length > 1) {
      const been = members.filter((p) => p.status === "been").length;
      const ring = 2 * Math.PI * 13;
      return (
        <g key={group.ids.join()} transform={transform}>
          <circle r="16" className="fill-surface" />
          <circle r="13" fill="none" strokeWidth="4" className="stroke-highlight" />
          <circle
            r="13"
            fill="none"
            strokeWidth="4"
            strokeDasharray={`${(ring * been) / members.length} ${ring}`}
            transform="rotate(-90)"
            className="stroke-primary"
          />
          <text y="4.5" textAnchor="middle" className="fill-text-primary text-[13px] font-semibold">
            {members.length}
          </text>
        </g>
      );
    }

    const place = members[0];
    const isTop = place.rank === 1;
    const been = place.status === "been";
    return (
      <g key={place.id} transform={`${transform}${isTop ? " scale(1.3)" : ""}`}>
        {isTop && <circle cy="-22" r="18" className="fill-highlight opacity-50" />}
        <path d={PIN} strokeWidth="2" className={`stroke-surface ${been ? "fill-primary" : "fill-highlight"}`} />
        <text
          y="-17.5"
          textAnchor="middle"
          className={`font-display text-[13px] font-semibold ${been ? "fill-on-primary" : "fill-on-highlight"}`}
        >
          {place.rank ?? "★"}
        </text>
      </g>
    );
  });
}

/** The part of the drawing that holds every pin. */
const PIN_VIEW = "540 10 420 520";

/** `id` names the street pattern: it must be unique on the page. */
export function LondonMap({ id, className = "" }: { id: string; className?: string }) {
  const river = THAMES.map(([lat, lng]) => {
    const { x, y } = project(lat, lng);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  return (
    <svg
      viewBox={PIN_VIEW}
      // Every pin always shows, centred; the oversized background, streets
      // and river fill whatever room the box has left over.
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
          <path d="M0 0H56M0 0V56" fill="none" strokeWidth="1" className="stroke-border" />
        </pattern>
      </defs>
      <rect x={-W} y={-H} width={3 * W} height={3 * H} className="fill-bg-secondary" />
      <rect x={-W} y={-H} width={3 * W} height={3 * H} fill={`url(#${id})`} />
      {PARKS.map(({ lat, lng, rx, ry }) => {
        const { x, y } = project(lat, lng);
        return <ellipse key={`${lat}`} cx={x} cy={y} rx={rx} ry={ry} className="fill-primary-subtle" />;
      })}
      <polyline
        points={river}
        fill="none"
        strokeWidth="16"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
        style={{ stroke: "var(--cuisine-seafood)" }}
      />
      <Pins />
    </svg>
  );
}
