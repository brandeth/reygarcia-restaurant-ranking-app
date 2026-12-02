import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-6 py-4">
        <Link href="/" className="font-display text-xl font-semibold text-text-primary">
          Tastemap.
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-6 pt-8 pb-16 sm:pt-16">
        <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
