"use client";

import { useId, useRef, useState, useTransition } from "react";
import { usePlaceActions } from "./place-actions";

/** Delete with an explicit confirmation (a nested modal alert dialog). */
export function DeletePlaceButton({ id, name }: { id: string; name: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const { deletePlace } = usePlaceActions();

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(undefined);
          ref.current?.showModal();
        }}
        className="h-11 rounded-full px-4 text-sm font-semibold text-danger hover:bg-danger/10"
      >
        Delete
      </button>
      <dialog
        ref={ref}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-xl border border-border bg-surface p-6 text-text-secondary shadow-lg backdrop:bg-black/40"
      >
        <h3 id={titleId} className="mb-2 text-xl">
          Delete {name}?
        </h3>
        <p id={descriptionId} className="mb-5 text-sm">
          It will be removed from your map and your ranking, along with its comparisons. This
          can&apos;t be undone.
        </p>
        {error && (
          <p role="alert" className="mb-4 text-sm font-medium text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => ref.current?.close()}
            className="h-11 rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary"
          >
            Keep it
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const result = await deletePlace(id);
                if (result?.error) setError(result.error);
              })
            }
            className="h-11 rounded-full bg-danger px-5 text-sm font-semibold text-bg-primary hover:opacity-90 disabled:opacity-70"
          >
            {pending ? "Deleting…" : "Delete place"}
          </button>
        </div>
      </dialog>
    </>
  );
}
