import type { Metadata } from "next";
import { Suspense } from "react";

import { GuestPlaceDetail } from "@/components/guest/guest-sheets";
import { PlaceDetailSkeleton } from "@/components/places/place-detail";
import { Sheet } from "@/components/ui/sheet";

export const metadata: Metadata = { title: "Place details (guest)" };

export default function GuestPlaceDetailSheet({ params }: PageProps<"/guest/places/[id]">) {
  return (
    <Sheet title="Place details" closeHref="/guest" variant="detail">
      <Suspense fallback={<PlaceDetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </Sheet>
  );
}

async function Detail({ params }: Pick<PageProps<"/guest/places/[id]">, "params">) {
  const { id } = await params;
  return <GuestPlaceDetail id={id} />;
}
