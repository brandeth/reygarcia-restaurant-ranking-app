/*
 * Groups pins that would overlap. Works in pixels at one zoom level, so
 * panning never changes the groups. Pure, with no path aliases, so `npm test`
 * can run it directly.
 */

export type PinPoint = { id: string; x: number; y: number };

export type PinGroup = {
  /** One id is a normal pin; more is a cluster. The first one anchors it. */
  ids: string[];
  x: number;
  y: number;
  /** Nudged off its real spot to stay clear of a solo pin. */
  moved: boolean;
};

/** One 44px tap target: closer than this and pins get in each other's way. */
export const PIN_GAP = 44;

/**
 * Earlier points win: each one joins the nearest group within `gap`, or starts
 * its own. Groups sit on their first point, so no two are closer than `gap`.
 *
 * Solo points (the #1) never join a group. Anything too close to one is pushed
 * out to `gap` first, so it isn't stuck underneath.
 */
export function groupPins(points: PinPoint[], soloIds: ReadonlySet<string>, gap = PIN_GAP): PinGroup[] {
  const solos = points.filter((p) => soloIds.has(p.id));
  const groups: PinGroup[] = [];

  for (const point of points) {
    if (soloIds.has(point.id)) continue;
    const { x, y, moved } = clearOf(solos, point, gap);

    let nearest: PinGroup | undefined;
    let nearestDistance = gap;
    for (const group of groups) {
      const distance = Math.hypot(group.x - x, group.y - y);
      if (distance < nearestDistance) {
        nearest = group;
        nearestDistance = distance;
      }
    }
    if (nearest) nearest.ids.push(point.id);
    else groups.push({ ids: [point.id], x, y, moved });
  }

  return [...solos.map(({ id, x, y }) => ({ ids: [id], x, y, moved: false })), ...groups];
}

function clearOf(solos: PinPoint[], point: PinPoint, gap: number) {
  let { x, y } = point;
  let moved = false;
  for (const solo of solos) {
    const dx = x - solo.x;
    const dy = y - solo.y;
    const distance = Math.hypot(dx, dy);
    if (distance >= gap) continue;
    moved = true;
    // Same spot: any direction will do, so go right.
    x = solo.x + (distance === 0 ? gap : (dx / distance) * gap);
    y = solo.y + (distance === 0 ? 0 : (dy / distance) * gap);
  }
  return { x, y, moved };
}

/**
 * The first zoom level after `zoom` where these points stop being one group.
 * Null when even `maxZoom` can't separate them (same building).
 */
export function splitZoom(
  pointsAt: (zoom: number) => PinPoint[],
  zoom: number,
  maxZoom: number,
  gap = PIN_GAP,
): number | null {
  for (let z = Math.floor(zoom) + 1; z <= maxZoom; z++) {
    if (groupPins(pointsAt(z), new Set(), gap).length > 1) return z;
  }
  return null;
}
