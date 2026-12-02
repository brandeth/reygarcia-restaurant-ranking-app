import Link from "next/link";

// Placeholder front door. The real landing page is build step 8.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-page flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl">Star ratings are useless. Rank where you actually eat.</h1>
      <p className="max-w-prose text-lg">
        Tastemap is your definitive map of where to eat.
      </p>
      <p>
        <Link
          href="/guest"
          className="inline-flex items-center rounded-full bg-primary px-6 py-3 font-semibold text-on-primary transition-colors hover:bg-primary-hover"
        >
          Try as guest
        </Link>
      </p>
    </main>
  );
}
