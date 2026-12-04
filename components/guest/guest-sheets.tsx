"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { DeletePlaceButton } from "@/components/places/delete-place-button";
import { PlaceDetail, PlaceDetailSkeleton } from "@/components/places/place-detail";
import { PlaceDetailActions } from "@/components/places/place-detail-actions";
import { PlaceForm } from "@/components/places/place-form";
import { PlaceFormSkeleton } from "@/components/places/place-form-skeleton";
import { LazyRankingCard, RankingCardSkeleton } from "@/components/ranking/lazy-ranking-card";
import type { PlaceFormState } from "@/lib/places/actions";
import { rankedPlaces, savePlace } from "@/lib/places/guest-data";
import {
  getGuestData,
  isLeaving,
  placeGuestByAnswers,
  today,
  updateGuest,
  useGuestData,
  useHydrated,
} from "@/lib/places/guest-store";
import { sampleDataset } from "@/lib/places/sample-data";
import type { Place } from "@/lib/places/types";
import { parsePlaceForm } from "@/lib/places/validation";
import { GUEST_BASE } from "./guest-provider";

/*
 * The guest versions of the /map sheets. They read this tab's copy, which the
 * server can't see, so each one waits for hydration before saying a place
 * doesn't exist.
 */

const detailsPath = (id: string) => `${GUEST_BASE}/places/${id}`;
const rankPath = (id: string, fromDetails: boolean) =>
  `${detailsPath(id)}/rank${fromDetails ? "?from=details" : ""}`;

/** The place with this id, or what to show instead. */
function useGuestPlace(id: string): { place?: Place; places: Place[]; fallback?: ReactNode } {
  const hydrated = useHydrated();
  const { places } = useGuestData();
  const place = places.find((p) => p.id === id);
  if (place) return { place, places };
  if (!hydrated) return { places, fallback: "loading" };
  // Just deleted: its sheet is on its way out.
  if (isLeaving(id)) return { places, fallback: null };
  return { places, fallback: <NotFound message="We couldn't find that place. It may have been deleted." /> };
}

function NotFound({ message }: { message: string }) {
  return (
    <div className="grid gap-4 px-6 pb-6">
      <p role="alert">{message}</p>
      <Link href={GUEST_BASE} className="font-semibold text-primary underline underline-offset-2">
        Back to the map
      </Link>
    </div>
  );
}

/** The form's save, against this tab's copy. Same rules and redirects as /map. */
function useSaveAction(id: string | null, fromDetails: boolean) {
  const router = useRouter();
  return async (_prev: PlaceFormState, formData: FormData): Promise<PlaceFormState> => {
    const { data, fieldErrors } = parsePlaceForm(formData);
    if (!data) return { fieldErrors };
    const before = id ? getGuestData().places.find((p) => p.id === id) : undefined;
    if (id && !before) return { error: "That place doesn't exist any more." };

    const placeId = id ?? crypto.randomUUID();
    updateGuest((guest) => savePlace(guest, placeId, data, today()));

    // Somewhere you've been goes straight into its first comparison.
    const nowBeen = data.status === "been" && (!before || before.status === "want");
    const next = nowBeen ? rankPath(placeId, fromDetails) : fromDetails ? detailsPath(placeId) : GUEST_BASE;
    router.push(next, { scroll: false });
    return {};
  };
}

export function GuestNewPlace() {
  const save = useSaveAction(null, false);
  return (
    <PlaceForm
      action={save}
      fallbackCenter={sampleDataset.meta.center}
      submitLabel="Save place"
      cancelHref={GUEST_BASE}
      photos={false}
    />
  );
}

export function GuestEditPlace({ id, fromDetails }: { id: string; fromDetails: boolean }) {
  const { place, fallback } = useGuestPlace(id);
  const save = useSaveAction(id, fromDetails);
  if (!place) return fallback === "loading" ? <PlaceFormSkeleton /> : fallback;
  return (
    <PlaceForm
      action={save}
      place={place}
      fallbackCenter={sampleDataset.meta.center}
      submitLabel="Save changes"
      cancelHref={fromDetails ? detailsPath(id) : GUEST_BASE}
      footerStart={<DeletePlaceButton id={place.id} name={place.name} />}
      photos={false}
    />
  );
}

export function GuestPlaceDetail({ id }: { id: string }) {
  const { place, places, fallback } = useGuestPlace(id);
  if (!place) return fallback === "loading" ? <PlaceDetailSkeleton /> : fallback;

  const editHref = `${detailsPath(id)}/edit?from=details`;
  return (
    <PlaceDetail
      place={place}
      rankedCount={places.filter((p) => p.rank !== null).length}
      actions={<PlaceDetailActions place={place} />}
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

export function GuestRankPlace({ id, fromDetails }: { id: string; fromDetails: boolean }) {
  const { place, places, fallback } = useGuestPlace(id);
  if (!place) return fallback === "loading" ? <RankingCardSkeleton /> : fallback;
  if (place.status !== "been") {
    return <NotFound message={`You can rank ${place.name} once you've been. Mark it as been first.`} />;
  }
  return (
    <LazyRankingCard
      place={place}
      ranked={rankedPlaces(places).filter((p) => p.id !== id)}
      closeHref={fromDetails ? detailsPath(id) : GUEST_BASE}
      onPlace={placeGuestByAnswers}
    />
  );
}
