"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { LatLng } from "@/lib/places/types";

const LocationPickerMap = dynamic(() => import("./location-picker-map"), {
  ssr: false,
  loading: () => (
    <div role="status" className="h-56 rounded-lg bg-bg-secondary motion-safe:animate-pulse">
      <span className="sr-only">Loading map…</span>
    </div>
  ),
});

type Props = {
  initial: LatLng | null;
  fallbackCenter: LatLng;
  error?: string;
};

/** Location field: a pin on a mini map, submitted as hidden lat/lng inputs. */
export function LocationPicker({ initial, fallbackCenter, error }: Props) {
  const [value, setValue] = useState<LatLng | null>(initial);
  const onChange = useCallback((next: LatLng | null) => setValue(next), []);
  const errorId = error ? "field-location-error" : undefined;

  return (
    <fieldset className="grid gap-1.5" aria-describedby={["field-location-hint", errorId].filter(Boolean).join(" ")}>
      <legend className="mb-1.5 text-sm font-semibold text-text-primary">Location</legend>
      <p id="field-location-hint" className="text-sm text-text-tertiary">
        Click the map to drop a pin, or pan it with the arrow keys and choose &ldquo;Pin map
        centre&rdquo;. Drag the pin to adjust.
      </p>
      <LocationPickerMap value={value} onChange={onChange} fallbackCenter={fallbackCenter} />
      <p aria-live="polite" className="text-sm text-text-secondary">
        {value
          ? `Pinned at ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}.`
          : "No location yet. You can save without one, but the place won't appear on your map."}
      </p>
      {error && (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <input type="hidden" name="lat" value={value?.lat ?? ""} />
      <input type="hidden" name="lng" value={value?.lng ?? ""} />
    </fieldset>
  );
}
