"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useId, useLayoutEffect, useRef, type ReactNode } from "react";

type Props = {
  title: string;
  description?: ReactNode;
  /** Where closing (×, Escape) navigates to. */
  closeHref: string;
  /**
   * "side" for forms, "detail" for a side sheet whose content brings its own
   * heading, "card" for a centred, focused moment (the comparison).
   */
  variant?: "side" | "detail" | "card";
  children: ReactNode;
};

const SIDE = "fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-sheet sm:border-l";

const VARIANTS = {
  side: SIDE,
  detail: SIDE,
  card: "m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-xl border backdrop:backdrop-blur-md",
};

/**
 * Side sheet (bottom-to-top full screen on mobile) built on a modal <dialog>:
 * the browser traps focus, makes the page behind inert, and handles Escape.
 * Focus returns to whatever opened it (the "Add a place" button, a popup link).
 */
export function Sheet(props: Props) {
  // Each push to a sheet URL (Add a place, Edit) starts fresh; browser
  // back/forward still restores a preserved draft (see Preserving UI state).
  const { bfcacheId } = useRouter();
  return (
    <Fragment key={bfcacheId}>
      <SheetDialog {...props} />
    </Fragment>
  );
}

function SheetDialog({ title, description, closeHref, variant = "side", children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const titleId = useId();
  const descriptionId = useId();

  // Layout effect: opening moves focus to ×, so it has to happen before any
  // content effect that puts focus somewhere better (the ranking question).
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    return () => {
      dialog.close();
      opener?.focus();
      // The opener may be gone, or about to go with the same update (the row of
      // a deleted place): land on the main region rather than the top of the page.
      window.setTimeout(() => {
        if (document.activeElement === document.body) {
          document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true });
        }
      });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(e) => {
        // Closing a file picker without choosing also fires "cancel", and it bubbles.
        if (e.target !== e.currentTarget) return;
        // Escape: navigate away instead of closing in place, so the URL matches.
        e.preventDefault();
        router.push(closeHref, { scroll: false });
      }}
      className={`${VARIANTS[variant]} flex flex-col border-border bg-surface p-0 text-text-secondary shadow-lg backdrop:bg-black/40`}
    >
      <header
        className={
          variant === "card"
            ? "flex items-center justify-between gap-4 px-4 pt-2 sm:px-6 sm:pt-4"
            : `flex justify-between gap-4 px-6 ${variant === "detail" ? "items-center pt-4 pb-2" : "items-start pt-6 pb-4"}`
        }
      >
        <div>
          <h2 id={titleId} className={variant === "side" ? "text-xl" : "font-body text-sm font-semibold"}>
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="mt-1 text-sm">
              {description}
            </p>
          )}
        </div>
        <Link
          href={closeHref}
          scroll={false}
          aria-label="Close"
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-text-tertiary hover:bg-bg-tertiary hover:text-text-primary"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </Link>
      </header>
      {children}
    </dialog>
  );
}
