"use client";

import { useEffect } from "react";

/*
 * The explorer keeps its filters and tab in the URL's query (see
 * filter-url.ts), written with history.replaceState, which Next folds into its
 * router. Sheets (add, details, rank, edit) have URLs of their own without
 * it, and closing one goes back to the bare path, so the explorer's last query
 * is remembered here and put back when the bare path shows again.
 *
 * Not useSearchParams: on a prerendered page it client-renders everything up
 * to the nearest Suspense boundary, and /guest's static shell (with the map
 * stand-in, its LCP) would turn into a fallback.
 */

let last: { base: string; search: string } | null = null;

/** Writes the explorer's view to the URL, if the explorer's own path is showing. */
export function writeExplorerUrl(base: string, search: string) {
  last = { base, search };
  const { pathname, search: current, hash } = window.location;
  if (pathname === base && current !== search) {
    window.history.replaceState(null, "", `${base}${search}${hash}`);
  }
}

/**
 * For the sheet slot's page at the explorer's path (no sheet open): back on
 * the bare path after a sheet closes, put the explorer's query back.
 */
export function RestoreExplorerUrl() {
  useEffect(() => {
    const { pathname, search, hash } = window.location;
    if (last && pathname === last.base && search === "" && last.search) {
      window.history.replaceState(null, "", `${last.base}${last.search}${hash}`);
    }
  }, []);
  return null;
}
