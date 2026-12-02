import Link from "next/link";

// Placeholder front door. The full landing page (feature highlights, product
// showcase) is build step 8. Signed-in visitors who hit /sign-in or /sign-up
// are sent straight to /map by proxy.ts.
export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-page items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="font-display text-xl font-semibold text-text-primary">
          Tastemap.
        </Link>
        <nav aria-label="Account">
          <ul className="flex items-center gap-2">
            <li>
              <Link
                href="/sign-in"
                className="inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
              >
                Sign in
              </Link>
            </li>
            <li>
              <Link
                href="/sign-up"
                className="inline-flex h-10 items-center rounded-full border border-border-strong px-4 text-sm font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
              >
                Sign up
              </Link>
            </li>
          </ul>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center gap-6 px-6 pb-16">
        <h1 className="max-w-3xl text-3xl">Star ratings are useless. Rank where you actually eat.</h1>
        <p className="max-w-prose text-lg">
          Tastemap is your definitive map of where to eat: every place you&apos;ve been, ranked
          head-to-head, and every place you still want to try.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/sign-up"
            className="inline-flex h-12 items-center rounded-full bg-primary px-6 font-semibold text-on-primary transition-colors hover:bg-primary-hover"
          >
            Sign up
          </Link>
          <Link
            href="/guest"
            className="inline-flex h-12 items-center rounded-full border border-border-strong px-6 font-semibold text-text-primary transition-colors hover:bg-bg-tertiary"
          >
            Try as guest
          </Link>
        </div>
        <p className="text-sm">
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover">
            Sign in
          </Link>
        </p>
      </main>
    </div>
  );
}
