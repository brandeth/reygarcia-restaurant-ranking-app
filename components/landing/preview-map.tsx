"use client";

import "leaflet/dist/leaflet.css";
import "@/components/map/map.css";

import { useEffect, useMemo, useState } from "react";
import { latLngBounds, type LatLngBounds } from "leaflet";
import { AttributionControl, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

import { TILE_URL } from "@/components/map/map-base";
import { clusterIcon, placePinIcon } from "@/components/map/pin-icon";
import { groupPins } from "@/lib/map/cluster";
import type { LocatedPlace } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { useRemountOnReveal } from "@/lib/use-remount-on-reveal";

/*
 * The landing page's real map: OSM tiles with the app's own pins and
 * clusters, as a still picture inside the app preview. Nothing in it is
 * interactive or focusable (it sits inside a role="img"), so the attribution
 * is plain text, without Leaflet's link prefix.
 */

export type PreviewMapProps = {
  places: LocatedPlace[];
  /** "all" fits every pin; a place id centres on it, close up. */
  focus: "all" | string;
};

const rankOf = (place: LocatedPlace) => place.rank ?? Number.MAX_SAFE_INTEGER;

export default function PreviewMap({ places, focus }: PreviewMapProps) {
  const scheme = useColorScheme();
  const mapKey = useRemountOnReveal();
  const bounds = useMemo(() => latLngBounds(places.map((p) => [p.lat, p.lng])), [places]);
  const focused = focus === "all" ? null : places.find((p) => p.id === focus);

  return (
    <div className={`size-full ${scheme === "dark" ? "tm-map--dark" : ""}`}>
      <MapContainer
        key={mapKey}
        className="tm-map size-full"
        {...(focused ? { center: [focused.lat, focused.lng], zoom: 14 } : { bounds, boundsOptions: { padding: [28, 28] } })}
        zoomSnap={0.25}
        zoomControl={false}
        attributionControl={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        scrollWheelZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <TileLayer url={TILE_URL} attribution="© OpenStreetMap contributors" maxZoom={19} />
        <AttributionControl position="bottomright" prefix={false} />
        <KeepInView bounds={focused ? null : bounds} />
        <Pins places={places} />
      </MapContainer>
    </div>
  );
}

/** The preview's box changes size with the page: keep every pin in view. */
function KeepInView({ bounds }: { bounds: LatLngBounds | null }) {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const observer = new ResizeObserver(() => {
      if (container.clientWidth === 0) return;
      map.invalidateSize();
      if (bounds) map.fitBounds(bounds, { padding: [28, 28], animate: false });
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, bounds]);
  return null;
}

/** The app's grouping rule (best ranked first, the #1 alone), drawn without any interaction. */
function Pins({ places }: { places: LocatedPlace[] }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  const markers = useMemo(() => {
    const byId = new Map(places.map((p) => [p.id, p]));
    const points = [...places]
      .sort((a, b) => rankOf(a) - rankOf(b) || a.name.localeCompare(b.name))
      .map((p) => ({ id: p.id, ...map.project([p.lat, p.lng], zoom) }));
    const solo = new Set(places.filter((p) => p.rank === 1).map((p) => p.id));
    return groupPins(points, solo).map((group) => {
      const members = group.ids.map((id) => byId.get(id)!);
      const been = members.filter((p) => p.status === "been").length;
      return {
        key: group.ids.join(),
        position: map.unproject([group.x, group.y], zoom),
        icon: members.length > 1 ? clusterIcon(been, members.length - been) : placePinIcon(members[0]),
        isTop: members.length === 1 && members[0].rank === 1,
      };
    });
  }, [map, places, zoom]);

  return markers.map(({ key, position, icon, isTop }) => (
    <Marker
      key={key}
      position={position}
      icon={icon}
      interactive={false}
      keyboard={false}
      // The #1 sits on top of its neighbours, as in the app.
      zIndexOffset={isTop ? 1000 : 0}
    />
  ));
}
