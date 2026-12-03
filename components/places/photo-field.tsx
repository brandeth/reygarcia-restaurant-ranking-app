"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";

import type { PhotoChange } from "@/lib/places/prepare-photo";
import { PhotoPicker } from "./photo-picker";

type Props = {
  /** The saved photo's URL, when editing. */
  current: string | null;
  onChange: (change: PhotoChange) => void;
  onPreparing: (preparing: boolean) => void;
  error?: string;
};

/** The form's optional photo: nothing is uploaded until the place is saved. */
export function PhotoField({ current, onChange, onPreparing, error }: Props) {
  const id = useId();
  const pickerRef = useRef<HTMLButtonElement>(null);
  // undefined = the saved photo, null = none, a URL = newly chosen.
  const [preview, setPreview] = useState<string | null>();
  const shown = preview === undefined ? current : preview;

  // Freed when replaced, not in an effect: effects also clean up when the form
  // is only hidden, and going back to the draft would show a broken image.
  function showPreview(next: string | null) {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(next);
  }

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="grid gap-1.5">
      <p id={`${id}-label`} className="text-sm font-semibold text-text-primary">
        Photo
      </p>
      <p id={`${id}-hint`} className="text-sm text-text-secondary">
        Optional, and only you can see it.
      </p>
      {shown && (
        <Image
          src={shown}
          alt={preview ? "The photo you chose" : "The current photo"}
          width={480}
          height={320}
          unoptimized
          className="aspect-3/2 w-full rounded-lg border border-border bg-bg-secondary object-cover"
        />
      )}
      <div className="flex flex-wrap items-start gap-2">
        <PhotoPicker
          buttonRef={pickerRef}
          describedBy={[`${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ")}
          label={shown ? "Change photo" : "Add a photo"}
          onPreparing={onPreparing}
          onPick={(photo) => {
            showPreview(URL.createObjectURL(photo.photo));
            onChange({ kind: "replace", ...photo });
          }}
        />
        {shown && (
          <button
            type="button"
            className="h-9 rounded-full px-3 text-sm font-semibold text-text-secondary hover:bg-bg-tertiary pointer-coarse:h-11"
            onClick={() => {
              showPreview(null);
              onChange({ kind: current ? "remove" : "keep" });
              pickerRef.current?.focus();
            }}
          >
            Remove photo
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" tabIndex={-1} className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
