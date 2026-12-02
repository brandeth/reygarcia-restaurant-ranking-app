"use client";

import "leaflet/dist/leaflet.css";
import "@/components/map/map.css";

import { useEffect, useMemo } from "react";
import { DomEvent, divIcon, type DragEndEvent } from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

import type { LatLng } from "@/lib/places/types";
import { useColorScheme } from "@/lib/use-color-scheme";
import { useRemountOnReveal } from "@/lib/use-remount-on-reveal";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const pickedIcon = divIcon({
  className: "tm-pin-box",
  html: '<span class="tm-pin tm-pin--ranked" aria-hidden="true"><span class="tm-pin__glyph"><span class="tm-pin__dot"></span></span></span>',
  iconSize: [44, 48],
  iconAnchor: [22, 40],
});

export type LocationPickerMapProps = {
  value: LatLng | null;
  onChange: (value: LatLng | null) => void;
  fallbackCenter: LatLng;
};

export default function LocationPickerMap({ value, onChange, fallbackCenter }: LocationPickerMapProps) {
  const scheme = useColorScheme();
  const mapKey = useRemountOnReveal();
  const start = value ?? fallbackCenter;

  return (
    <div className="grid gap-2">
      <div className={["relative h-56 overflow-hidden rounded-lg border border-border", scheme === "dark" && "tm-map--dark"].filter(Boolean).join(" ")}>
        <MapContainer
          key={mapKey}
          className="tm-map size-full"
          center={[start.lat, start.lng]}
          zoom={value ? 16 : 13}
          scrollWheelZoom
        >
          <TileLayer url={TILE_URL} attribution={ATTRIBUTION} maxZoom={19} />
          <ClickToPick onChange={onChange} />
          <ResizeOnOpen />
          {value && (
            <DraggablePin value={value} onChange={onChange} />
          )}
          <CenterButtons hasValue={Boolean(value)} onChange={onChange} />
        </MapContainer>
        {/* Crosshair marks the map centre for the "Pin map centre" button. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 z-[400] size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-text-primary/60"
        />
      </div>
    </div>
  );
}

function ClickToPick({ onChange }: { onChange: LocationPickerMapProps["onChange"] }) {
  useMapEvents({
    click: (e) => onChange({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }),
  });
  return null;
}

/** The map mounts inside a just-opened dialog; recompute its size once visible. */
function ResizeOnOpen() {
  const map = useMap();
  useEffect(() => {
    const id = window.setTimeout(() => map.invalidateSize(), 50);
    return () => window.clearTimeout(id);
  }, [map]);
  return null;
}

function DraggablePin({ value, onChange }: { value: LatLng; onChange: LocationPickerMapProps["onChange"] }) {
  const handlers = useMemo(
    () => ({
      dragend: (e: DragEndEvent) => {
        const p = e.target.getLatLng();
        onChange({ lat: round(p.lat), lng: round(p.lng) });
      },
    }),
    [onChange],
  );
  return (
    <Marker
      position={[value.lat, value.lng]}
      icon={pickedIcon}
      draggable
      keyboard={false}
      eventHandlers={handlers}
    />
  );
}

/** Keyboard path: pan with arrow keys (map is focusable), then pin the centre. */
function CenterButtons({ hasValue, onChange }: { hasValue: boolean; onChange: LocationPickerMapProps["onChange"] }) {
  const map = useMap();
  const btn =
    "h-9 rounded-full border border-border-strong bg-surface px-3 text-sm font-semibold text-text-primary shadow-sm hover:bg-bg-tertiary";
  return (
    <div className="leaflet-bottom leaflet-left">
      <div
        // Keep button clicks from also dropping a pin underneath them.
        ref={(el) => {
          if (el) {
            DomEvent.disableClickPropagation(el);
            DomEvent.disableScrollPropagation(el);
          }
        }}
        className="leaflet-control m-2! flex gap-2"
      >
        <button
          type="button"
          className={btn}
          onClick={() => {
            const c = map.getCenter();
            onChange({ lat: round(c.lat), lng: round(c.lng) });
          }}
        >
          Pin map centre
        </button>
        {hasValue && (
          <button type="button" className={btn} onClick={() => onChange(null)}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}

/** ~1 m precision is plenty for a restaurant pin. */
function round(n: number) {
  return Math.round(n * 1e5) / 1e5;
}
