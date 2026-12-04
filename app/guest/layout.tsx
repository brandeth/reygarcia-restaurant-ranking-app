import Link from "next/link";

import { GuestProvider } from "@/components/guest/guest-provider";
import { GuestResetButton } from "@/components/guest/guest-reset-button";

/**
 * Guest shell, the same shape as /map: header, the map (children) and a
 * `sheet` slot for details, forms and ranking. Nothing here reads a session.
 */
export default function GuestLayout({ children, sheet }: LayoutProps<"/guest">) {
  return (
    <GuestProvider>
      <div className="flex h-dvh flex-col">
        <header className="flex items-center justify-between gap-2 border-b border-border bg-surface px-4 py-3 sm:px-6">
          <Link href="/" className="font-display text-lg font-semibold text-text-primary sm:text-xl">
            Tastemap.
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/guest/places/new"
              scroll={false}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-3 text-sm font-semibold text-on-primary whitespace-nowrap shadow-sm transition-colors hover:bg-primary-hover sm:px-4"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>
                Add<span className="sr-only sm:not-sr-only"> a place</span>
              </span>
            </Link>
            <GuestResetButton />
            <Link
              href="/sign-up"
              className="inline-flex h-10 items-center rounded-full border border-border-strong px-3 text-sm font-semibold whitespace-nowrap text-text-primary transition-colors hover:bg-bg-tertiary sm:px-4"
            >
              Sign up
            </Link>
          </div>
        </header>

        {/* Focusable so closing a sheet always has somewhere to return focus. */}
        <main tabIndex={-1} className="relative flex-1 outline-none">
          {children}
        </main>
        {sheet}
      </div>
    </GuestProvider>
  );
}
