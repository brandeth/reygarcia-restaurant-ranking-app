import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/app/(auth)/actions";
import { LazyPlaceMap } from "@/components/map/lazy-place-map";
import { requireUser } from "@/lib/auth";
import { getMyPlaces } from "@/lib/places/db";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = { title: "Your map" };

// Until a user picks a default city, empty maps open on the sample city.
const FALLBACK = sampleDataset.meta;

export default function MapPage() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-6 py-3">
        <Link href="/map" className="font-display text-xl font-semibold text-text-primary">
          Tastemap.
        </Link>
        <Suspense fallback={<div className="h-9 w-40" aria-hidden="true" />}>
          <AccountMenu />
        </Suspense>
      </header>

      <main className="relative flex-1">
        <h1 className="sr-only">Your food map</h1>
        <Suspense fallback={<MapLoading />}>
          <MyMap />
        </Suspense>
      </main>
    </div>
  );
}

async function AccountMenu() {
  const user = await requireUser();
  return (
    <div className="flex items-center gap-3">
      {user.email && <p className="hidden text-sm text-text-tertiary sm:block">{user.email}</p>}
      <form action={signOut}>
        <button
          type="submit"
          className="h-9 rounded-full border border-border-strong px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}

async function MyMap() {
  const places = await getMyPlaces();

  return (
    <>
      <LazyPlaceMap
        places={places}
        fallbackCenter={FALLBACK.center}
        fallbackZoom={FALLBACK.defaultZoom}
        className="size-full"
      />
      {places.length === 0 && <EmptyState />}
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
        Add the places you love and the ones you&apos;re itching to try. Each time you mark
        one as been, a couple of quick &ldquo;which was better?&rdquo; questions slot it into
        your ranking.
      </p>
      <p className="text-sm text-text-tertiary">
        Adding places is coming next. Meanwhile,{" "}
        <Link href="/guest" className="font-semibold text-primary underline underline-offset-2">
          explore the London sample map
        </Link>
        .
      </p>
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
