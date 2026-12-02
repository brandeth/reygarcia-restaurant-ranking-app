"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { markAsBeen } from "@/lib/places/actions";
import type { Place } from "@/lib/places/types";

/** Quick actions inside a pin's popup on the signed-in map. */
export function PlacePopupActions({ place }: { place: Place }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  return (
    <div className="mt-3 grid gap-2">
      <div className="flex flex-wrap gap-2">
        {place.status === "want" && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await markAsBeen(place.id);
                setError(result.error);
              })
            }
            className="h-9 rounded-full bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-70"
          >
            {pending ? "Saving…" : "I've been"}
          </button>
        )}
        <Link
          href={`/map/places/${place.id}/edit`}
          scroll={false}
          className="inline-flex h-9 items-center rounded-full border border-border-strong px-3 text-sm font-semibold text-text-primary! no-underline! hover:bg-bg-tertiary"
        >
          Edit<span className="sr-only"> {place.name}</span>
        </Link>
      </div>
      {error && (
        <p role="alert" className="m-0! text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
