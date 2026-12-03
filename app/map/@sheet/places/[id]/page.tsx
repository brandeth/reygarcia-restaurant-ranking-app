import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DeletePlaceButton } from "@/components/places/delete-place-button";
import { PlaceDetail, PlaceDetailSkeleton } from "@/components/places/place-detail";
import { PlaceDetailActions } from "@/components/places/place-detail-actions";
import { PlacePhotoActions } from "@/components/places/place-photo-actions";
import { Sheet } from "@/components/ui/sheet";
import { getMyPlaces } from "@/lib/places/db";

export const metadata: Metadata = { title: "Place details" };

export default function PlaceDetailSheet({ params }: PageProps<"/map/places/[id]">) {
  return (
    <Sheet title="Place details" closeHref="/map" variant="detail">
      <Suspense fallback={<PlaceDetailSkeleton />}>
        <MyPlaceDetail params={params} />
      </Suspense>
    </Sheet>
  );
}

async function MyPlaceDetail({ params }: Pick<PageProps<"/map/places/[id]">, "params">) {
  const { id } = await params;
  // All of them, for "#3 of 14".
  const places = await getMyPlaces();
  const place = places.find((p) => p.id === id);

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

  const editHref = `/map/places/${place.id}/edit?from=details`;
  return (
    <PlaceDetail
      place={place}
      rankedCount={places.filter((p) => p.rank !== null).length}
      actions={<PlaceDetailActions place={place} />}
      photoActions={<PlacePhotoActions place={place} />}
      addLocation={
        <Link href={editHref} scroll={false} className="font-semibold text-primary underline underline-offset-2">
          Add a location
        </Link>
      }
      footer={
        <>
          <DeletePlaceButton id={place.id} name={place.name} />
          <Link
            href={editHref}
            scroll={false}
            className="inline-flex h-11 items-center rounded-full border border-border-strong px-6 font-semibold text-text-primary hover:bg-bg-tertiary"
          >
            Edit
          </Link>
        </>
      }
    />
  );
}
