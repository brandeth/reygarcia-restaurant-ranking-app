/*
 * A London street, drawn flat, for the edges of the landing page's green
 * scenes: restaurant shopfronts with striped awnings in front, the skyline
 * behind (a dome, the Shard), and the app's map pins marking the restaurants
 * on a dotted route. After dark the windows light up. Decorative. Colours come
 * from the `.tm-scene` variables in globals.css, so it must sit inside a
 * `.tm-scene`.
 */

type Rect = [x: number, y: number, w: number, h: number];
type Pin = { x: number; y: number; scale: number; kind: "want" | "been" };

const GROUND = 520;

/** The skyline behind: lighter, further away. */
const BACK: Rect[] = [
  [-10, 170, 80, 350],
  [92, 268, 70, 252],
  [240, 300, 70, 220],
  [318, 350, 80, 170],
  [398, 400, 60, 120],
];
/** A dome on a drum, and the Shard. */
const DOME = { cx: 127, cy: 268, r: 34 };
const SHARD = "178,520 178,250 202,130 226,250 226,520";

/** The street in front: shops with a flat or pitched roof. */
const SHOPS: { x: number; top: number; w: number; roof: "flat" | "pitched"; awning: boolean }[] = [
  { x: -6, top: 330, w: 96, roof: "pitched", awning: true },
  { x: 90, top: 372, w: 84, roof: "flat", awning: false },
  { x: 174, top: 352, w: 80, roof: "pitched", awning: true },
  { x: 254, top: 408, w: 92, roof: "flat", awning: false },
  { x: 346, top: 436, w: 96, roof: "pitched", awning: true },
];

/** Two arrangements, so the left and right sides don't mirror each other. */
const LAYOUTS: { pins: Pin[]; route: string }[] = [
  {
    pins: [
      { x: 42, y: 262, scale: 1.3, kind: "been" },
      { x: 214, y: 290, scale: 1.05, kind: "want" },
      { x: 394, y: 384, scale: 0.85, kind: "been" },
    ],
    route: "M42 262C110 240 160 262 214 290S330 350 394 384",
  },
  {
    pins: [
      { x: 42, y: 262, scale: 1.15, kind: "want" },
      { x: 214, y: 290, scale: 0.95, kind: "been" },
      { x: 394, y: 384, scale: 1, kind: "want" },
    ],
    route: "M42 262C110 240 160 262 214 290S330 350 394 384",
  },
];

/** The app's pin: a teardrop whose tip sits on (0, 0). */
const PIN = "M0 0C-3 -6 -12 -12 -12 -22A12 12 0 1 1 12 -22C12 -12 3 -6 0 0Z";
/** The want-to-try star, centred in the pin's head. */
const STAR = "0,-29 1.9,-24.6 6.6,-24.2 3,-21.1 4.1,-16.5 0,-19 -4.1,-16.5 -3,-21.1 -6.6,-24.2 -1.9,-24.6";

function windows(x: number, top: number, w: number, rows: number) {
  const cols = Math.max(2, Math.floor(w / 30));
  const gap = w / cols;
  const out: Rect[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) out.push([x + c * gap + gap / 2 - 6, top + 18 + r * 30, 12, 16]);
  }
  return out;
}

function Shop({ x, top, w, roof, awning }: (typeof SHOPS)[number]) {
  const shopTop = GROUND - 64;
  const rows = Math.max(1, Math.floor((shopTop - top - 24) / 30));
  return (
    <g>
      <rect x={x} y={top} width={w} height={GROUND - top} style={{ fill: "var(--scene-tree)" }} />
      {roof === "pitched" && (
        <polygon points={`${x},${top} ${x + w / 2},${top - 30} ${x + w},${top}`} style={{ fill: "var(--scene-tree)" }} />
      )}
      {windows(x, top, w, rows).map(([wx, wy, ww, wh]) => (
        <rect key={`${wx}-${wy}`} x={wx} y={wy} width={ww} height={wh} rx="2" style={{ fill: "var(--scene-window)" }} />
      ))}
      {/* The shopfront: a lit window, a door and, for restaurants, an awning. */}
      <rect x={x + 8} y={shopTop + 22} width={w * 0.55} height={34} rx="2" style={{ fill: "var(--scene-window)" }} />
      <rect x={x + w - 24} y={shopTop + 18} width={14} height={46} style={{ fill: "var(--scene-sky-top)" }} />
      {awning &&
        Array.from({ length: 6 }, (_, i) => (
          <rect
            key={i}
            x={x + 4 + (i * (w - 8)) / 6}
            y={shopTop}
            width={(w - 8) / 6}
            height={14}
            style={{ fill: i % 2 ? "var(--scene-ink)" : "var(--color-highlight)" }}
          />
        ))}
    </g>
  );
}

/**
 * One side of the street, anchored bottom-left; `flip` mirrors the buildings
 * for the right (the pins stay unmirrored, in a second arrangement). It fades
 * out at the bottom, into whatever is below.
 */
export function Street({ flip = false, className = "" }: { flip?: boolean; className?: string }) {
  const { pins, route } = LAYOUTS[flip ? 1 : 0];
  const mirror = flip ? "translate(440 0) scale(-1 1)" : undefined;
  return (
    <svg
      viewBox="0 0 440 520"
      preserveAspectRatio={flip ? "xMaxYMax meet" : "xMinYMax meet"}
      aria-hidden="true"
      className={`[mask-image:linear-gradient(to_top,transparent,black_30%)] ${className}`}
    >
      <g transform={mirror} style={{ fill: "var(--scene-tree-light)" }}>
        {BACK.map(([x, y, w, h]) => (
          <rect key={`b${x}`} x={x} y={y} width={w} height={h} />
        ))}
        <rect x={DOME.cx - 30} y={DOME.cy} width={60} height={GROUND - DOME.cy} />
        <circle cx={DOME.cx} cy={DOME.cy} r={DOME.r} />
        <rect x={DOME.cx - 3} y={DOME.cy - DOME.r - 22} width={6} height={24} />
        <polygon points={SHARD} />
      </g>

      <g transform={mirror}>
        <path
          d={route}
          fill="none"
          strokeWidth="2.5"
          strokeDasharray="1 7"
          strokeLinecap="round"
          opacity="0.7"
          style={{ stroke: "var(--scene-ink)" }}
        />
        {SHOPS.map((shop) => (
          <Shop key={shop.x} {...shop} />
        ))}
      </g>

      {pins.map(({ x, y, scale, kind }) => (
        <g
          key={`${x}-${y}`}
          transform={`translate(${flip ? 440 - x : x} ${y}) scale(${scale})`}
          // Honey pins glow after dark, like the lit windows.
          style={kind === "want" ? { filter: "var(--scene-glow)" } : undefined}
        >
          <path
            d={PIN}
            strokeWidth="2"
            style={{
              fill: kind === "want" ? "var(--color-highlight)" : "var(--scene-ink)",
              stroke: "var(--scene-tree)",
            }}
          />
          {kind === "want" ? (
            <polygon points={STAR} style={{ fill: "var(--color-on-highlight)" }} />
          ) : (
            <circle cy="-22" r="5" style={{ fill: "var(--color-primary)" }} />
          )}
        </g>
      ))}
    </svg>
  );
}
