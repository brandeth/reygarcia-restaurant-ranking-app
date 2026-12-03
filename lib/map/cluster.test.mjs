import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { groupPins, PIN_GAP, splitZoom } from "./cluster.ts";

const none = new Set();
const ids = (groups) => groups.map((g) => g.ids);

/** Web Mercator, as Leaflet projects it. */
function project({ id, lat, lng }, zoom) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    id,
    x: size * (lng / 360 + 0.5),
    y: size * (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)),
  };
}

test("pins a tap target apart stay separate, closer ones join", () => {
  const a = { id: "a", x: 0, y: 0 };
  assert.deepEqual(ids(groupPins([a, { id: "b", x: PIN_GAP, y: 0 }], none)), [["a"], ["b"]]);
  assert.deepEqual(ids(groupPins([a, { id: "b", x: PIN_GAP - 1, y: 0 }], none)), [["a", "b"]]);
});

test("a pin joins the nearest group, which stays on its first pin", () => {
  const groups = groupPins(
    [
      { id: "a", x: 0, y: 0 },
      { id: "b", x: 60, y: 0 },
      { id: "c", x: 40, y: 0 },
    ],
    none,
  );
  assert.deepEqual(ids(groups), [["a"], ["b", "c"]]);
  assert.equal(groups[1].x, 60);
});

test("a solo pin never joins a group, and its neighbours move clear of it", () => {
  const groups = groupPins(
    [
      { id: "top", x: 0, y: 0 },
      { id: "near", x: 10, y: 0 },
      { id: "same-spot", x: 0, y: 0 },
      { id: "far", x: -200, y: 0 },
    ],
    new Set(["top"]),
  );
  assert.deepEqual(ids(groups), [["top"], ["near", "same-spot"], ["far"]]);
  assert.deepEqual(groups.map((g) => g.moved), [false, true, false]);
  assert.equal(groups[1].x, PIN_GAP);
});

test("splitZoom finds where a group comes apart, or null for one building", () => {
  const spread = (z) => [
    { id: "a", x: 0, y: 0 },
    { id: "b", x: 2 ** z, y: 0 },
  ];
  assert.equal(splitZoom(spread, 2, 19), 6);
  assert.equal(splitZoom(() => [{ id: "a", x: 5, y: 5 }, { id: "b", x: 5, y: 5 }], 2, 19), null);
});

test("the London sample: every place is in one group, and none overlap", () => {
  const { places } = JSON.parse(readFileSync(new URL("../../data/sample-places.json", import.meta.url), "utf8"));
  const top = new Set([places.find((p) => p.rank === 1).id]);
  for (const zoom of [10, 11, 12, 13, 15, 17, 19]) {
    const groups = groupPins(places.map((p) => project(p, zoom)), top);
    assert.deepEqual(groups.flatMap((g) => g.ids).sort(), places.map((p) => p.id).sort());
    for (const [i, a] of groups.entries()) {
      for (const b of groups.slice(i + 1)) {
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= PIN_GAP - 0.001, `${a.ids} and ${b.ids} at ${zoom}`);
      }
    }
  }
});
