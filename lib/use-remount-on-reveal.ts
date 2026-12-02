"use client";

import { useLayoutEffect, useState } from "react";

/**
 * With Cache Components, Next hides previous routes in React <Activity>
 * instead of unmounting them: effects are cleaned up on hide and re-run on
 * show. react-leaflet's MapContainer can't survive that (its map instance is
 * removed in cleanup, then reused), so it throws when the route reappears.
 *
 * Use the returned value as a `key`: it changes whenever the component is
 * hidden, so the map is rebuilt from scratch when it's shown again.
 */
export function useRemountOnReveal(): number {
  const [key, setKey] = useState(0);
  useLayoutEffect(() => () => setKey((k) => k + 1), []);
  return key;
}
