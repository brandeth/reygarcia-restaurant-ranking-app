import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { getMyPlaces } from "@/lib/places/db";
import { sampleDataset } from "@/lib/places/sample-data";
import { hasLocation } from "@/lib/places/types";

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
  const unlocated = places.filter((p) => !hasLocation(p));

  return (
    <>
      <LazyPlaceMap
        places={places}
        fallbackCenter={FALLBACK.center}
        fallbackZoom={FALLBACK.defaultZoom}
        editable
        className="size-full"
      />
      {places.length === 0 && <EmptyState />}
      {unlocated.length > 0 && (
        <aside
          aria-labelledby="unlocated-title"
          className="absolute bottom-8 left-1/2 z-[1000] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 rounded-lg border border-border bg-surface px-4 py-3 text-sm shadow-md"
        >
          <h2 id="unlocated-title" className="mb-1 font-body text-sm font-semibold">
            {unlocated.length === 1 ? "1 place has" : `${unlocated.length} places have`} no
            location yet
          </h2>
          <ul className="flex flex-wrap gap-x-3 gap-y-1">
            {unlocated.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/map/places/${p.id}/edit`}
                  scroll={false}
                  className="font-semibold text-primary underline underline-offset-2"
                >
                  {p.name}
                  <span className="sr-only">: add a location</span>
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </>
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
