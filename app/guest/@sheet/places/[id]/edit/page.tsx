import type { Metadata } from "next";
import { Suspense } from "react";

import { GuestEditPlace } from "@/components/guest/guest-sheets";
import { PlaceFormSkeleton } from "@/components/places/place-form-skeleton";
import { Sheet } from "@/components/ui/sheet";

export const metadata: Metadata = { title: "Edit place (guest)" };

export default function GuestEditPlaceSheet({ params, searchParams }: PageProps<"/guest/places/[id]/edit">) {
  return (
    <Sheet title="Edit place" closeHref="/guest">
      <Suspense fallback={<PlaceFormSkeleton />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </Sheet>
  );
}

async function Content({
  params,
  searchParams,
}: Pick<PageProps<"/guest/places/[id]/edit">, "params" | "searchParams">) {
  const { id } = await params;
  // Opened from the details: Cancel and Save go back there.
  const fromDetails = (await searchParams).from === "details";
  return <GuestEditPlace id={id} fromDetails={fromDetails} />;
}
