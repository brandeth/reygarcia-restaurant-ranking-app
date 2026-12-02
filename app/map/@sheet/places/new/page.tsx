import type { Metadata } from "next";
import { Suspense } from "react";

import { PlaceForm } from "@/components/places/place-form";
import { PlaceFormSkeleton } from "@/components/places/place-form-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { createPlace } from "@/lib/places/actions";
import { centerOf, getMyPlaces } from "@/lib/places/db";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = { title: "Add a place" };

export default function NewPlaceSheet() {
  return (
    <Sheet
      title="Add a place"
      description="Somewhere you've been, or somewhere you want to try."
      closeHref="/map"
    >
      <Suspense fallback={<PlaceFormSkeleton />}>
        <NewPlaceForm />
      </Suspense>
    </Sheet>
  );
}

async function NewPlaceForm() {
  const places = await getMyPlaces();
  return (
    <PlaceForm
      action={createPlace}
      fallbackCenter={centerOf(places, sampleDataset.meta.center)}
      submitLabel="Save place"
    />
  );
}
