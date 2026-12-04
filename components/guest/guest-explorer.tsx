"use client";

import Link from "next/link";

import { PlaceExplorer } from "@/components/explorer/place-explorer";
import { useGuestData } from "@/lib/places/guest-store";
import { sampleDataset } from "@/lib/places/sample-data";
import { GuestResetButton } from "./guest-reset-button";

const { meta } = sampleDataset;

/** The guest's map and list: the London sample, theirs to change until the tab closes. */
export function GuestExplorer() {
  const { places, edited } = useGuestData();
  return (
    <PlaceExplorer
      places={places}
      city={meta.city}
      fallbackCenter={meta.center}
      fallbackZoom={meta.defaultZoom}
      editable
      notice={<GuestNotice edited={edited} />}
    />
  );
}

/** Says up front that the map ends with the tab; after a change, the way to keep it. */
function GuestNotice({ edited }: { edited: boolean }) {
  return (
    // A div: the reset link brings its confirmation <dialog>, which a <p> can't hold.
    <div className="rounded-md bg-bg-secondary px-3 py-2 text-sm">
      {edited ? (
        <>
          Saved in this tab only.{" "}
          <Link href="/sign-up" className="font-semibold text-primary underline underline-offset-2">
            Sign up
          </Link>{" "}
          to keep a map of your own
          {/* The header's Start over button needs room phones don't have. */}
          <span className="sm:hidden">
            , or <GuestResetButton variant="link" />
          </span>
          .
        </>
      ) : (
        "A sample map to play with: add, rank and edit freely. Changes last until you close this tab."
      )}
    </div>
  );
}
