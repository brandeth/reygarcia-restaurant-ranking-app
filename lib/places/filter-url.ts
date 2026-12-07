import type { PlaceFilters } from "./filter";
import type { PlaceStatus, PriceLevel } from "./types";

// Pure and free of path aliases (type imports only), so `npm test` can run it
// directly in Node.

/** What the explorer keeps in its URL: the filters and the open tab. */
export type ExplorerView = { filters: PlaceFilters; tab: PlaceStatus };

const DEFAULT_TAB: PlaceStatus = "been";
const MAX_QUERY = 100;

const isStatus = (value: string | null): value is PlaceStatus => value === "been" || value === "want";
const list = (value: string | null) =>
  (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
const unique = <T>(items: T[]) => [...new Set(items)];

/**
 * `?q=soho&status=want&cuisine=Thai&price=2,3&tag=date-night,walk-in&tab=want`.
 * Only what differs from the defaults is written, so an unfiltered view on the
 * first tab is the bare path. Lists are comma-separated, which reads better in
 * a shared link than repeated keys (tags and cuisines never hold commas).
 */
export function viewToSearch({ filters, tab }: ExplorerView): string {
  const params = new URLSearchParams();
  const query = filters.query.trim();
  if (query) params.set("q", query);
  if (filters.status) params.set("status", filters.status);
  if (filters.cuisines.length) params.set("cuisine", filters.cuisines.join(","));
  if (filters.prices.length) params.set("price", [...filters.prices].sort().join(","));
  if (filters.tags.length) params.set("tag", filters.tags.join(","));
  if (tab !== DEFAULT_TAB) params.set("tab", tab);
  // Commas are fine in a query and read better than %2C in a shared link.
  const search = params.toString().replace(/%2C/gi, ",");
  return search ? `?${search}` : "";
}

/**
 * Reads a view back, forgiving anything hand-edited or out of date: unknown
 * keys and values that can't be right (a price of 7) are dropped rather than
 * failing. Cuisines and tags are kept as given, even ones no place has any
 * more: the cuisine row shows a pick like that so it can be switched off.
 */
export function searchToView(search: string): ExplorerView {
  const params = new URLSearchParams(search);
  const status = params.get("status");
  const tab = params.get("tab");
  const prices = unique(list(params.get("price")).map(Number)).filter(
    (n): n is PriceLevel => n === 1 || n === 2 || n === 3 || n === 4,
  );
  const filters: PlaceFilters = {
    query: (params.get("q") ?? "").slice(0, MAX_QUERY),
    status: isStatus(status) ? status : null,
    // The cuisine row picks one at a time.
    cuisines: list(params.get("cuisine")).slice(0, 1),
    prices: prices.sort(),
    tags: unique(list(params.get("tag"))),
  };
  // A status filter shows only that tab's places, so it decides the tab.
  return { filters, tab: filters.status ?? (isStatus(tab) ? tab : DEFAULT_TAB) };
}
