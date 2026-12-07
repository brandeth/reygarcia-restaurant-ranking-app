import assert from "node:assert/strict";
import { test } from "node:test";

import { searchToView, viewToSearch } from "./filter-url.ts";

const NONE = { query: "", status: null, cuisines: [], prices: [], tags: [] };
const view = (filters = {}, tab = "been") => ({ filters: { ...NONE, ...filters }, tab });

test("the default view is the bare path", () => {
  assert.equal(viewToSearch(view()), "");
  assert.equal(viewToSearch(view({ query: "   " })), "");
  assert.deepEqual(searchToView(""), view());
});

test("every filter and the tab round-trip", () => {
  const full = view(
    { query: "soho bao", status: "want", cuisines: ["North African"], prices: [2, 3], tags: ["date-night", "walk-in"] },
    "want",
  );
  const search = viewToSearch(full);
  assert.equal(search, "?q=soho+bao&status=want&cuisine=North+African&price=2,3&tag=date-night,walk-in&tab=want");
  assert.deepEqual(searchToView(search), full);
});

test("a comma typed in the search survives", () => {
  assert.equal(searchToView(viewToSearch(view({ query: "fish, chips" }))).filters.query, "fish, chips");
});

test("only the tab", () => {
  assert.equal(viewToSearch(view({}, "want")), "?tab=want");
  assert.deepEqual(searchToView("?tab=want"), view({}, "want"));
});

test("hand-edited links are forgiven, not fatal", () => {
  assert.deepEqual(
    searchToView("?price=4,7,x,2,2&status=maybe&tab=nope&cuisine=Thai,Basque&tag=,spicy,,spicy&utm_source=chat"),
    view({ prices: [2, 4], cuisines: ["Thai"], tags: ["spicy"] }),
  );
  assert.equal(searchToView(`?q=${"a".repeat(500)}`).filters.query.length, 100);
});

test("a status filter decides the tab", () => {
  assert.equal(searchToView("?status=want&tab=been").tab, "want");
  assert.equal(searchToView("?status=been").tab, "been");
});
