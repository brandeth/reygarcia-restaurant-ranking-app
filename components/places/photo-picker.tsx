"use client";

import { useRef, useState, type Ref } from "react";

import { preparePhoto, type PreparedPhoto } from "@/lib/places/prepare-photo";

type Props = {
  label: string;
  /** Replaces the label while the caller saves. */
  pendingLabel?: string;
  onPick: (photo: PreparedPhoto) => void;
  /** Lets a form hold off saving until the photo is ready. */
  onPreparing?: (preparing: boolean) => void;
  buttonRef?: Ref<HTMLButtonElement>;
  describedBy?: string;
};

/** A button that opens the photo library / camera / file dialog, then shrinks the choice. */
export function PhotoPicker({ label, pendingLabel, onPick, onPreparing, buttonRef, describedBy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState<string>();
  const busy = preparing || Boolean(pendingLabel);

  async function onChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // so the same file can be chosen again
    if (!file) return;
    setError(undefined);
    setPreparing(true);
    onPreparing?.(true);
    try {
      onPick(await preparePhoto(file));
    } catch {
      setError("That file can't be opened as a photo here. Try a JPEG or PNG.");
    } finally {
      setPreparing(false);
      onPreparing?.(false);
    }
  }

  return (
    <div className="grid justify-items-start gap-1">
      <input ref={inputRef} type="file" accept="image/*" hidden onChange={onChange} />
      <button
        ref={buttonRef}
        type="button"
        // aria-disabled rather than disabled, so focus stays put while it works.
        aria-disabled={busy}
        aria-describedby={describedBy}
        onClick={() => !busy && inputRef.current?.click()}
        className="h-9 rounded-full border border-border-strong px-3 text-sm font-semibold text-text-primary hover:bg-bg-tertiary aria-disabled:opacity-70 pointer-coarse:h-11"
      >
        {preparing ? "Preparing…" : (pendingLabel ?? label)}
      </button>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
