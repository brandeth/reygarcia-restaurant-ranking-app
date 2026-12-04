import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { markBeen, moveToWant, placeAt, rankedPlaces, removePlace, savePlace, unrank } from "./guest-data.ts";

const sample = JSON.parse(readFileSync(new URL("../../data/sample-places.json", import.meta.url), "utf8"));
const seed = {
  places: sample.places.map((p) => ({ ...p, status: p.status === "ranked" ? "been" : "want", visitedOn: null })),
  comparisons: sample.comparisons,
  edited: false,
};

const order = (data) => rankedPlaces(data.places).map((p) => p.id);
const byId = (data, id) => data.places.find((p) => p.id === id);

/** Ranks are exactly 1..n, with no gaps or repeats. */
function assertTidy(data) {
  const ranks = data.places.map((p) => p.rank).filter((r) => r !== null).sort((a, b) => a - b);
  assert.deepEqual(ranks, ranks.map((_, i) => i + 1));
}

const input = {
  name: "Test Kitchen",
  status: "been",
  cuisine: "British",
  cuisine_group: "british",
  specialty: "",
  area: "Soho",
  address: "",
  lat: null,
  lng: null,
  price_level: 2,
  tags: ["date-night"],
  note: "",
  website: null,
  visited_on: null,
  visits: 1,
};

test("the seed starts tidy and unedited", () => {
  assertTidy(seed);
  assert.equal(seed.edited, false);
});

test("placing a new place moves the others down", () => {
  const before = order(seed);
  const added = savePlace(seed, "new", input, "2026-12-04");
  const placed = placeAt(added, "new", 3, [{ aId: "new", bId: before[2], result: "a", date: "2026-12-04" }]);
  assert.deepEqual(order(placed), [...before.slice(0, 2), "new", ...before.slice(2)]);
  assert.equal(placed.comparisons.length, seed.comparisons.length + 1);
  assert.equal(placed.edited, true);
  assertTidy(placed);
});

test("re-ranking leaves the old spot first", () => {
  const before = order(seed);
  const moved = placeAt(seed, before[0], before.length, []);
  assert.deepEqual(order(moved), [...before.slice(1), before[0]]);
  assertTidy(moved);
});

test("a rank past the end goes last; want places can't be ranked", () => {
  const want = seed.places.find((p) => p.status === "want").id;
  assert.equal(placeAt(seed, want, 1, []), seed);
  const unranked = unrank(seed, order(seed)[4]);
  const placed = placeAt(unranked, order(seed)[4], 99, []);
  assert.equal(byId(placed, order(seed)[4]).rank, order(seed).length);
  assertTidy(placed);
});

test("unrank, move to want and delete all close the gap", () => {
  const third = order(seed)[2];
  for (const next of [unrank(seed, third), moveToWant(seed, third), removePlace(seed, third)]) {
    assertTidy(next);
    assert.equal(order(next).length, order(seed).length - 1);
  }
  const moved = moveToWant(seed, third);
  assert.equal(byId(moved, third).status, "want");
  assert.equal(byId(moved, third).visits, 0);

  const deleted = removePlace(seed, third);
  assert.equal(byId(deleted, third), undefined);
  assert.ok(deleted.comparisons.every((c) => c.aId !== third && c.bId !== third));
});

test("I've been turns a want place into an unranked been place", () => {
  const want = seed.places.find((p) => p.status === "want").id;
  const been = markBeen(seed, want, "2026-12-04");
  assert.equal(byId(been, want).status, "been");
  assert.equal(byId(been, want).rank, null);
  assert.equal(byId(been, want).visitedOn, "2026-12-04");
});

test("saving a ranked place as want to try takes it out of the ranking", () => {
  const first = order(seed)[0];
  const saved = savePlace(seed, first, { ...input, status: "want", visits: 0 }, "2026-12-04");
  assert.equal(byId(saved, first).status, "want");
  assert.equal(byId(saved, first).rank, null);
  assert.equal(byId(saved, first).name, "Test Kitchen");
  assertTidy(saved);
});
