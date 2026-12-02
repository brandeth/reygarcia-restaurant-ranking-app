import Link from "next/link";
import { Suspense } from "react";

import { signOut } from "@/app/(auth)/actions";
import { requireUser } from "@/lib/auth";

/**
 * Signed-in shell: header + the map (children) + a `sheet` slot for the
 * add/edit forms. On client navigation to /map/places/*, the map stays
 * mounted and only the sheet slot changes.
 */
export default function MapLayout({ children, sheet }: LayoutProps<"/map">) {
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-4 py-3 sm:px-6">
        <Link href="/map" className="font-display text-xl font-semibold text-text-primary">
          Tastemap.
        </Link>
        <div className="flex items-center gap-3">
          <Link
            href="/map/places/new"
            scroll={false}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary-hover"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Add a place
          </Link>
          <Suspense fallback={<div className="h-10 w-24" aria-hidden="true" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>

      <main className="relative flex-1">{children}</main>
      {sheet}
    </div>
  );
}

async function AccountMenu() {
  const user = await requireUser();
  return (
    <div className="flex items-center gap-3">
      {user.email && <p className="hidden text-sm text-text-tertiary md:block">{user.email}</p>}
      <form action={signOut}>
        <button
          type="submit"
          className="h-10 rounded-full border border-border-strong px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
