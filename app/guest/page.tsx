import type { Metadata } from "next";
import Link from "next/link";

import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = {
  title: "London (guest)",
};

// Foundation view: the sample city on the map. Session-scoped guest state,
// the ranked rail and filters arrive in later build steps.
export default function GuestPage() {
  const { meta, places } = sampleDataset;
  const ranked = places.filter((p) => p.rank !== null).length;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-6 py-3">
        <Link href="/" className="font-display text-xl font-semibold text-text-primary">
          Tastemap
        </Link>
        <p className="text-sm text-text-tertiary">
          {meta.city} · {ranked} ranked · {places.length - ranked} want to try
        </p>
      </header>

      <main className="relative flex-1">
        <h1 className="sr-only">{meta.city} food map</h1>
        <LazyPlaceMap
          places={places}
          fallbackCenter={meta.center}
          fallbackZoom={meta.defaultZoom}
          className="size-full"
        />
      </main>
    </div>
  );
}
