import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { activeFilterCount, filterPlaces, isFiltering, mostUsed, NO_FILTERS } from "./filter.ts";

const sample = JSON.parse(readFileSync(new URL("../../data/sample-places.json", import.meta.url), "utf8"));
const places = sample.places.map((p) => ({ ...p, status: p.status === "ranked" ? "been" : p.status }));
const names = (filters) => filterPlaces(places, { ...NO_FILTERS, ...filters }).map((p) => p.name);

test("no filters returns the same list", () => {
  assert.equal(filterPlaces(places, NO_FILTERS), places);
  assert.equal(isFiltering({ ...NO_FILTERS, query: "  " }), false);
});

test("search ignores case, accents and punctuation", () => {
  assert.deepEqual(names({ query: "song que" }), ["Sông Quê Café"]);
  assert.deepEqual(names({ query: "ST JOHN" }), ["St. JOHN"]);
  assert.deepEqual(names({ query: "café deco" }), ["Café Deco"]);
  assert.deepEqual(names({ query: "xian" }), ["Master Wei"]);
});

test("every search word has to match, in any field a row shows", () => {
  assert.deepEqual(names({ query: "thai soho" }), ["Kiln"]);
  assert.deepEqual(names({ query: "thai mars" }), []);
});

test("punctuation alone matches everything rather than nothing", () => {
  assert.equal(names({ query: "..." }).length, places.length);
});

test("cuisines and prices are alternatives", () => {
  assert.equal(names({ cuisines: ["Thai", "Italian"] }).length, 6);
  assert.equal(names({ prices: [1, 4] }).length, 8);
});

test("tags narrow", () => {
  const one = names({ tags: ["date-night"] });
  const two = names({ tags: ["date-night", "wood-fire"] });
  assert.equal(one.length, 4);
  assert.deepEqual(two, ["Brat"]);
});

test("different kinds combine", () => {
  assert.deepEqual(names({ status: "been", cuisines: ["Thai"], prices: [2], query: "soho" }), ["Kiln"]);
  assert.equal(activeFilterCount({ ...NO_FILTERS, status: "been", cuisines: ["Thai"], prices: [2] }), 3);
});

test("a price filter leaves out places without a price", () => {
  const unknown = { ...places[0], priceLevel: null };
  assert.deepEqual(filterPlaces([unknown], { ...NO_FILTERS, prices: [1, 2, 3, 4] }), []);
});

test("most used values come first, then by name", () => {
  assert.deepEqual(mostUsed(["b", "a", "c", "c"]), ["c", "a", "b"]);
});
