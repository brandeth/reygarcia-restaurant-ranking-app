/*
 * London's skyline in three depths, for the sign-in panel: pale towers and
 * clouds far back (the BT Tower among them), the landmarks in the middle (the
 * London Eye, the Gherkin, the Walkie-Talkie, Elizabeth Tower) and a row of
 * rooftops in front, whose colour (`--scene-tree`) carries on below as the
 * ground the panel's place list sits on. A honey #1 pin and two white pins
 * stand on the roofs; after dark the windows light up (`--scene-window`).
 * Drawn for 800×260 with the ground at the bottom edge. Decorative.
 */

const GROUND = 260;
const PIN = "M0 0C-3 -6 -12 -12 -12 -22A12 12 0 1 1 12 -22C12 -12 3 -6 0 0Z";

/** [x, y, width] of each front roof; every one runs down to the ground. */
const ROOFS = [
  [0, 226, 52],
  [52, 210, 58],
  [110, 232, 40],
  [150, 218, 80],
  [230, 228, 62],
  [292, 206, 58],
  [350, 222, 70],
  [420, 236, 50],
  [470, 212, 90],
  [560, 228, 40],
  [600, 200, 80],
  [680, 230, 40],
  [720, 214, 80],
] as const;

/** Two rows of windows on the taller roofs, every other bay lit. */
const WINDOWS = ROOFS.flatMap(([x, y, w], b) => {
  if (GROUND - y < 30) return [];
  const rows = GROUND - y > 44 ? [y + 10, y + 24] : [y + 10];
  const lit = [];
  for (let wx = x + 8; wx + 5 <= x + w - 6; wx += 12) {
    for (const [r, wy] of rows.entries()) {
      if ((wx + r + b) % 3 !== 0) lit.push({ x: wx, y: wy });
    }
  }
  return lit;
});

// The panel's sky is dark, so depth reads as light against it: the back row
// palest and faint, the landmarks a lighter green, the front roofs darkest.
const FAR = "color-mix(in oklch, var(--scene-sky) 50%, var(--scene-ink))";
const MID = "color-mix(in oklch, var(--scene-sky) 75%, var(--scene-ink))";
const far = { fill: FAR };
const mid = { fill: MID };
const midLine = { stroke: MID };
const near = { fill: "var(--scene-tree)" };

function Rect({ r, style }: { r: readonly [number, number, number, number]; style: object }) {
  return <rect x={r[0]} y={r[1]} width={r[2]} height={r[3]} style={style} />;
}

export function Skyline({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 800 ${GROUND}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" className={className}>
      {/* Far: pale towers and clouds, half-faded into the sky. */}
      <g opacity="0.3">
        {(
          [
            [110, 58, 80, 14],
            [500, 34, 96, 16],
            [680, 24, 64, 12],
            [250, 90, 56, 10],
          ] as const
        ).map((c) => (
          <rect key={c[0]} x={c[0]} y={c[1]} width={c[2]} height={c[3]} rx={c[3] / 2} style={far} />
        ))}
        {(
          [
            [30, 200, 50, 60],
            [95, 185, 45, 75],
            [300, 150, 40, 110],
            [560, 118, 50, 142],
            [700, 92, 60, 168],
            [712, 78, 36, 14],
          ] as const
        ).map((r) => (
          <Rect key={`${r[0]}-${r[1]}`} r={r} style={far} />
        ))}
        {/* BT Tower: a shaft, its rings of dishes and the mast. */}
        <Rect r={[463, 70, 14, 190]} style={far} />
        <Rect r={[455, 96, 30, 8]} style={far} />
        <Rect r={[457, 108, 26, 6]} style={far} />
        <Rect r={[455, 118, 30, 8]} style={far} />
        <Rect r={[469, 40, 2, 30]} style={far} />
      </g>

      {/* Middle: the landmarks. */}
      <g>
        <Rect r={[0, 215, 60, 45]} style={mid} />
        <Rect r={[68, 198, 46, 62]} style={mid} />

        {/* The London Eye: rim, spokes, pods and its A-frame legs. */}
        <g style={midLine} fill="none">
          <circle cx="210" cy="168" r="52" strokeWidth="3" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return (
              <line
                key={i}
                x1="210"
                y1="168"
                x2={(210 + 52 * Math.cos(a)).toFixed(1)}
                y2={(168 + 52 * Math.sin(a)).toFixed(1)}
                strokeWidth="1"
              />
            );
          })}
          <line x1="188" y1={GROUND} x2="210" y2="168" strokeWidth="4" />
          <line x1="232" y1={GROUND} x2="210" y2="168" strokeWidth="4" />
        </g>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          return (
            <circle
              key={i}
              cx={(210 + 52 * Math.cos(a)).toFixed(1)}
              cy={(168 + 52 * Math.sin(a)).toFixed(1)}
              r="3.5"
              style={mid}
            />
          );
        })}
        <circle cx="210" cy="168" r="5" style={mid} />

        <Rect r={[270, 182, 40, 78]} style={mid} />
        {/* The Gherkin. */}
        <path d="M352 260C348 185 356 125 380 96C404 125 412 185 408 260Z" style={mid} />
        <Rect r={[425, 160, 42, 100]} style={mid} />
        {/* The Walkie-Talkie, wider at the top. */}
        <path d="M524 260L518 142Q552 124 590 132L582 260Z" style={mid} />
        <Rect r={[600, 176, 36, 84]} style={mid} />
        {/* Elizabeth Tower: the clock, the belfry and the spire. */}
        <Rect r={[724, 122, 26, 138]} style={mid} />
        <Rect r={[721, 116, 32, 8]} style={mid} />
        <polygon points="724,116 737,74 750,116" style={mid} />
        <Rect r={[736, 60, 2, 16]} style={mid} />
        <circle cx="737" cy="138" r="7" style={far} />
        <Rect r={[760, 192, 40, 68]} style={mid} />
      </g>

      {/* Front: rooftops, the colour of the ground below them. */}
      <g style={near}>
        {ROOFS.map(([x, y, w]) => (
          <rect key={x} x={x} y={y} width={w} height={GROUND - y} />
        ))}
        <polygon points="150,218 190,198 230,218" />
        <rect x="330" y="194" width="8" height="12" />
        <rect x="620" y="188" width="6" height="12" />
      </g>
      <g style={{ fill: "var(--scene-window)" }}>
        {WINDOWS.map(({ x, y }) => (
          <rect key={`${x}-${y}`} x={x} y={y} width="5" height="6" />
        ))}
      </g>

      {/* Pins on the roofs: the #1 in honey, two places still to rank. */}
      {(
        [
          [80, 210],
          [640, 200],
        ] as const
      ).map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d={PIN} style={{ fill: "var(--scene-ink)" }} />
          <circle cy="-22" r="4.5" style={{ fill: "var(--scene-sky)" }} />
        </g>
      ))}
      <g transform="translate(312 206) scale(1.15)" style={{ filter: "var(--scene-glow)" }}>
        <path d={PIN} style={{ fill: "var(--color-highlight)" }} />
        <text
          y="-17"
          textAnchor="middle"
          className="font-display text-[13px] font-semibold"
          style={{ fill: "var(--color-on-highlight)" }}
        >
          1
        </text>
      </g>
    </svg>
  );
}
