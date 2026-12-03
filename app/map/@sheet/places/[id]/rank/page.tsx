import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LazyRankingCard, RankingCardSkeleton } from "@/components/ranking/lazy-ranking-card";
import { Sheet } from "@/components/ui/sheet";
import { placeByAnswers } from "@/lib/places/actions";
import { getMyPlaces } from "@/lib/places/db";

export const metadata: Metadata = { title: "Rank a place" };

export default function RankPlaceSheet({ params, searchParams }: PageProps<"/map/places/[id]/rank">) {
  return (
    <Sheet title="Rank a place" closeHref="/map" variant="card">
      <Suspense fallback={<RankingCardSkeleton />}>
        <RankPlace params={params} searchParams={searchParams} />
      </Suspense>
    </Sheet>
  );
}

async function RankPlace({
  params,
  searchParams,
}: Pick<PageProps<"/map/places/[id]/rank">, "params" | "searchParams">) {
  const { id } = await params;
  // Opened from the detail sheet: finishing goes back there.
  const fromDetails = (await searchParams).from === "details";
  const places = await getMyPlaces();
  const place = places.find((p) => p.id === id);

  if (!place || place.status !== "been") {
    return (
      <div className="grid gap-4 px-6 pb-6">
        <p role="alert">
          {place
            ? `You can rank ${place.name} once you've been. Mark it as been first.`
            : "We couldn't find that place. It may have been deleted."}
        </p>
        <Link href="/map" className="font-semibold text-primary underline underline-offset-2">
          Back to your map
        </Link>
      </div>
    );
  }

  return (
    <LazyRankingCard
      place={place}
      // getMyPlaces() returns ranked places first, in order.
      ranked={places.filter((p) => p.rank !== null && p.id !== place.id)}
      closeHref={fromDetails ? `/map/places/${place.id}` : "/map"}
      onPlace={placeByAnswers}
    />
  );
}
