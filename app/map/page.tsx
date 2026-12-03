import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PlaceExplorer } from "@/components/explorer/place-explorer";
import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { getMyPlaces } from "@/lib/places/db";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = { title: "Your map" };

// Until a user picks a default city, empty maps open on the sample city.
const FALLBACK = sampleDataset.meta;

export default function MapPage() {
  return (
    <>
      <h1 className="sr-only">Your food map</h1>
      <Suspense fallback={<MapLoading />}>
        <MyMap />
      </Suspense>
    </>
  );
}

async function MyMap() {
  const places = await getMyPlaces();

  if (places.length === 0) {
    return (
      <>
        <LazyPlaceMap
          places={places}
          fallbackCenter={FALLBACK.center}
          fallbackZoom={FALLBACK.defaultZoom}
          className="absolute inset-0"
        />
        <EmptyState />
      </>
    );
  }

  return (
    <PlaceExplorer
      places={places}
      fallbackCenter={FALLBACK.center}
      fallbackZoom={FALLBACK.defaultZoom}
      editable
    />
  );
}

function EmptyState() {
  return (
    <section
      aria-labelledby="empty-title"
      className="absolute inset-x-4 top-4 z-[1000] mx-auto max-w-sm rounded-xl border border-border bg-surface p-6 shadow-lg"
    >
      <h2 id="empty-title" className="mb-2 text-xl">
        Your map is waiting
      </h2>
      <p className="mb-4 text-sm">
        Add the places you love and the ones you&apos;re itching to try. Each time you mark one
        as been, a couple of quick &ldquo;which was better?&rdquo; questions slot it into your
        ranking.
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link
          href="/map/places/new"
          scroll={false}
          className="inline-flex h-10 items-center rounded-full bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover"
        >
          Add your first place
        </Link>
        <Link href="/guest" className="text-sm font-semibold text-primary underline underline-offset-2">
          Explore the London sample
        </Link>
      </div>
    </section>
  );
}

function MapLoading() {
  return (
    <div role="status" className="size-full bg-bg-secondary motion-safe:animate-pulse">
      <span className="sr-only">Loading your map…</span>
    </div>
  );
}
