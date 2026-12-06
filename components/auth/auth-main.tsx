import Link from "next/link";
import type { ReactNode } from "react";

/** The auth pages' form column: the form centred, a footer below. */
export function AuthMain({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col px-2 sm:px-6 lg:px-10">
      <main className="flex flex-1 justify-center py-8 sm:py-12 lg:items-center">
        <div className="w-full max-w-sm">{children}</div>
      </main>
      <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border py-4 text-sm">
        <Link href="/" className="font-semibold text-text-primary hover:underline">
          Back to home
        </Link>
        <p>Your places stay private to you.</p>
      </footer>
    </div>
  );
}
