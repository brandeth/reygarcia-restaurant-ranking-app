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
    <div role="status" className="grid gap-6 px-4 pb-6 sm:px-6">
      <span className="sr-only">Loading your next question…</span>
      <div aria-hidden="true" className="grid justify-items-center gap-2">
        <div className="h-3 w-32 rounded-full bg-bg-secondary" />
        <div className="h-8 w-56 rounded-md bg-bg-secondary" />
        <div className="h-1 w-40 rounded-full bg-bg-secondary" />
      </div>
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="h-52 rounded-xl bg-bg-secondary" />
        <div className="h-52 rounded-xl bg-bg-secondary" />
      </div>
      <div aria-hidden="true" className="grid justify-items-center gap-2">
        <div className="h-11 w-60 rounded-full bg-bg-secondary" />
        <div className="h-6 w-24 rounded-full bg-bg-secondary" />
      </div>
    </div>
  );
}
