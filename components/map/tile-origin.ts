// Kept apart from map-base.tsx, which imports Leaflet: code that only needs
// the address (the lazy loader's preconnect) mustn't pull the map bundle in.
export const TILE_ORIGIN = "https://tile.openstreetmap.org";
