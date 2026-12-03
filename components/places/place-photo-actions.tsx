"use client";

import { useRef, useState, useTransition } from "react";

import { TwoStepButton } from "@/components/ui/two-step-button";
import { changePlacePhoto } from "@/lib/places/actions";
import { appendPhoto, type PhotoChange } from "@/lib/places/prepare-photo";
import type { Place } from "@/lib/places/types";
import { PhotoPicker } from "./photo-picker";

/** Add, change or remove the photo straight from the details. */
export function PlacePhotoActions({ place }: { place: Place }) {
  const pickerRef = useRef<HTMLButtonElement>(null);
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ error?: string; done?: string }>({});

  async function save(change: PhotoChange, done: string) {
    setStatus({});
    const formData = new FormData();
    appendPhoto(formData, change);
    try {
      const result = await changePlacePhoto(place.id, formData);
      setStatus(result.error ? {} : { done });
      return result;
    } catch {
      return { error: "We couldn't reach Tastemap. Check your connection and try again." };
    }
  }

  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-start gap-x-6 gap-y-1">
        <PhotoPicker
          buttonRef={pickerRef}
          label={place.photo ? "Change photo" : "Add a photo"}
          pendingLabel={pending ? "Saving…" : undefined}
          onPick={(photo) =>
            startTransition(async () => {
              const { error } = await save({ kind: "replace", ...photo }, "Photo saved.");
              if (error) setStatus({ error });
            })
          }
        />
        {place.photo && (
          <TwoStepButton
            label="Remove photo"
            groupLabel={`Remove the photo of ${place.name}`}
            question="Remove this photo? It can't be undone."
            confirmLabel="Remove"
            pendingLabel="Removing…"
            action={async () => {
              const result = await save({ kind: "remove" }, "Photo removed.");
              // This button is about to disappear.
              if (!result.error) pickerRef.current?.focus();
              return result;
            }}
          />
        )}
      </div>
      <p role="status" className="sr-only">
        {status.done}
      </p>
      {status.error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {status.error}
        </p>
      )}
    </div>
  );
}
