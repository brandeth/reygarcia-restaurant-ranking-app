"use client";

import dynamic from "next/dynamic";
import type { RankingCardProps } from "./ranking-card";

// Client-only: the first question depends on answers saved in this browser,
// which the server can't know.
const RankingCard = dynamic(() => import("./ranking-card"), {
  ssr: false,
  loading: () => <RankingCardSkeleton />,
});

export function LazyRankingCard(props: RankingCardProps) {
  return <RankingCard {...props} />;
}

export function RankingCardSkeleton() {
  return (
    <div role="status" className="grid gap-5 px-4 pb-5 sm:px-6">
      <span className="sr-only">Loading your next question…</span>
      <div aria-hidden="true" className="h-16 w-2/3 rounded-md bg-bg-secondary" />
      <div aria-hidden="true" className="grid grid-cols-2 gap-3">
        <div className="h-48 rounded-xl bg-bg-secondary" />
        <div className="h-48 rounded-xl bg-bg-secondary" />
      </div>
      <div aria-hidden="true" className="h-12 rounded-full bg-bg-secondary" />
    </div>
  );
}
