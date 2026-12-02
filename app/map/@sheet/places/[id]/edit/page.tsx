import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DeletePlaceButton } from "@/components/places/delete-place-button";
import { PlaceForm } from "@/components/places/place-form";
import { PlaceFormSkeleton } from "@/components/places/place-form-skeleton";
import { Sheet } from "@/components/ui/sheet";
import { updatePlace } from "@/lib/places/actions";
import { centerOf, getMyPlace, getMyPlaces } from "@/lib/places/db";
import { sampleDataset } from "@/lib/places/sample-data";

export const metadata: Metadata = { title: "Edit place" };

export default function EditPlaceSheet({ params }: PageProps<"/map/places/[id]/edit">) {
  return (
    <Sheet title="Edit place" closeHref="/map">
      <Suspense fallback={<PlaceFormSkeleton />}>
        <EditPlaceForm params={params} />
      </Suspense>
    </Sheet>
  );
}

async function EditPlaceForm({ params }: { params: PageProps<"/map/places/[id]/edit">["params"] }) {
  const { id } = await params;
  const place = await getMyPlace(id);

  if (!place) {
    return (
      <div className="grid gap-4 px-6 pb-6">
        <p role="alert">We couldn&apos;t find that place. It may have been deleted.</p>
        <Link href="/map" className="font-semibold text-primary underline underline-offset-2">
          Back to your map
        </Link>
      </div>
    );
  }

  const places = await getMyPlaces();
  return (
    <PlaceForm
      action={updatePlace.bind(null, place.id)}
      place={place}
      fallbackCenter={centerOf(places, sampleDataset.meta.center)}
      submitLabel="Save changes"
      footerStart={<DeletePlaceButton id={place.id} name={place.name} />}
    />
  );
}
