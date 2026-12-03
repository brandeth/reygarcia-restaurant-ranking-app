import type { Metadata } from "next";
import Link from "next/link";

import { PlaceExplorer } from "@/components/explorer/place-explorer";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = {
  title: "London (guest)",
};

// The sample city, read-only. Session-scoped guest state (adding and ranking
// places) arrives with the full guest mode in build step 8.
export default function GuestPage() {
  const { meta, places } = sampleDataset;

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-6 py-3">
        <Link href="/" className="font-display text-xl font-semibold text-text-primary">
          Tastemap.
        </Link>
        <Link
          href="/sign-up"
          className="inline-flex h-10 items-center rounded-full border border-border-strong px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
        >
          Sign up
        </Link>
      </header>

      <main className="relative flex-1">
        <h1 className="sr-only">{meta.city} food map</h1>
        <PlaceExplorer
          places={places}
          city={meta.city}
          fallbackCenter={meta.center}
          fallbackZoom={meta.defaultZoom}
        />
      </main>
    </div>
  );
}
