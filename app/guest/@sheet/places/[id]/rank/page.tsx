import type { Metadata } from "next";
import { Suspense } from "react";

import { GuestRankPlace } from "@/components/guest/guest-sheets";
import { RankingCardSkeleton } from "@/components/ranking/lazy-ranking-card";
import { Sheet } from "@/components/ui/sheet";

export const metadata: Metadata = { title: "Rank a place (guest)" };

export default function GuestRankPlaceSheet({ params, searchParams }: PageProps<"/guest/places/[id]/rank">) {
  return (
    <Sheet title="Rank a place" closeHref="/guest" variant="card">
      <Suspense fallback={<RankingCardSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Sheet>
  );
}

async function Content({
  params,
  searchParams,
}: Pick<PageProps<"/guest/places/[id]/rank">, "params" | "searchParams">) {
  const { id } = await params;
  // Opened from the details: finishing goes back there.
  const fromDetails = (await searchParams).from === "details";
  return <GuestRankPlace id={id} fromDetails={fromDetails} />;
}
