"use client";

import { useRouter } from "next/navigation";
import { useId, useRef } from "react";

import { resetGuest, useGuestData } from "@/lib/places/guest-store";
import { GUEST_BASE } from "./guest-provider";

/**
 * "Start over": back to the untouched London sample, after a confirmation.
 * The header has the icon button from 640px; phones get the text link in the
 * rail's note instead, where the header has no room for it.
 */
export function GuestResetButton({
  variant = "header",
}: {
  variant?: "header" | "link";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const router = useRouter();
  const { edited } = useGuestData();

  return (
    <>
      {variant === "link" ? (
        <button
          type="button"
          onClick={() => ref.current?.showModal()}
          className="font-semibold text-primary underline underline-offset-2"
        >
          start over
        </button>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.showModal()}
          className="hidden h-10 items-center gap-1.5 rounded-full border border-border-strong px-3 text-sm font-semibold whitespace-nowrap text-text-primary transition-colors hover:bg-bg-tertiary sm:inline-flex"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          {/* Icon only below 768px; the name stays for screen readers. */}
          <span className="sr-only md:not-sr-only">Start over</span>
        </button>
      )}
      <dialog
        ref={ref}
        role="alertdialog"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-xl border border-border bg-surface p-6 text-text-secondary shadow-lg backdrop:bg-black/40"
      >
        <h2 id={titleId} className="mb-2 text-xl">
          Start over?
        </h2>
        <p id={descriptionId} className="mb-5 text-sm">
          {edited
            ? "Your changes are cleared and the London sample comes back as it was."
            : "Nothing has changed yet: this is the London sample as it comes."}
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            autoFocus
            onClick={() => ref.current?.close()}
            className="h-11 rounded-full px-4 text-sm font-semibold text-text-primary hover:bg-bg-tertiary"
          >
            {edited ? "Keep changes" : "Close"}
          </button>
          {edited && (
            <button
              type="button"
              onClick={() => {
                ref.current?.close();
                resetGuest();
                router.push(GUEST_BASE, { scroll: false });
                // The link goes with the note it sits in: land on the main region.
                if (variant === "link") {
                  window.setTimeout(() => document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true }));
                }
              }}
              className="h-11 rounded-full bg-primary px-5 text-sm font-semibold text-on-primary hover:bg-primary-hover"
            >
              Start over
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
