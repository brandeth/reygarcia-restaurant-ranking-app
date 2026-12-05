import Link from "next/link";
import type { ReactNode } from "react";

import { AppPreview } from "@/components/landing/app-preview";
import { FeatureCards } from "@/components/landing/feature-cards";
import { Street } from "@/components/landing/street";
import { LandingDuel } from "@/components/landing/landing-duel";
import {
  PlaceMarquee,
  type MarqueePlace,
} from "@/components/landing/place-marquee";
import { StackedPanels } from "@/components/landing/stacked-panels";
import { rankedPlaces } from "@/lib/places/guest-data";
import { sampleDataset } from "@/lib/places/sample-data";

// The front door. Static: nothing here reads the session (proxy.ts sends
// signed-in visitors on /sign-in and /sign-up straight to /map).
//
// Laid out after a product landing page: a scene with the app in front of it,
// cards that each show a piece of the real UI, the ranking to try, numbers
// from the sample. The scene is Grove's herb green over a London street;
// everything shown is the real London sample.

const { places, comparisons } = sampleDataset;
const top10 = rankedPlaces(places).slice(0, 10);
const rankedCount = places.filter((p) => p.rank !== null).length;
const duelSubject = places.find((p) => p.id === "gymkhana")!;
const areaCount = new Set(places.map((p) => p.area)).size;
/** Ranked first, best first, then the want-to-try list: only what the strip draws. */
const marqueePlaces: MarqueePlace[] = [
  ...rankedPlaces(places),
  ...places
    .filter((p) => p.rank === null)
    .sort((a, b) => a.name.localeCompare(b.name)),
].map(({ id, name, area, cuisineGroup }) => ({ id, name, area, cuisineGroup }));

/** The scene's two buttons; their colours (globals.css) change with the sky. */
const inkButton =
  "inline-flex h-12 items-center justify-center rounded-full bg-(--scene-button) px-7 font-semibold text-(--scene-button-ink) shadow-sm transition-opacity hover:opacity-90";
const paperButton =
  "inline-flex h-12 items-center justify-center rounded-full bg-(--scene-button-alt) px-7 font-semibold text-(--scene-button-alt-ink) shadow-sm ring-1 ring-(--scene-button-alt-ring) backdrop-blur-sm transition-opacity ring-inset hover:opacity-90";

export default function Home() {
  return (
    // How far the app picture reaches up into the hero's scene.
    <main className="[--hero-overlap:10rem] sm:[--hero-overlap:12rem] lg:[--hero-overlap:16rem]">
      <StackedPanels>
        {/* The intro pins; the app picture slides up over it, then the page scrolls normally. */}
        <div data-panel className="overflow-hidden bg-bg-primary">
          <Hero />
        </div>
        <div
          data-panel
          // Up into the scene, see-through where it overlaps (so the scene shows
          // beside the picture) and solid page colour from the scene's bottom on.
          style={{
            marginTop: "calc(var(--hero-overlap) * -1)",
            background:
              "linear-gradient(to bottom, transparent calc(var(--hero-overlap) * 0.3), var(--color-bg-primary) var(--hero-overlap))",
          }}
        >
          <div className="px-4 pb-16 sm:px-6 lg:pb-24">
            <div className="mx-auto max-w-6xl">
              <AppPreview />
            </div>
          </div>
          <Neighbourhoods />
          <Features />
          <TryIt />
          <Numbers />
          <Why />
          <Closing />
          <footer className="border-t border-border">
            <div className="mx-auto flex w-full max-w-page flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm sm:px-6">
              <p>
                <span className="font-display font-semibold text-text-primary">
                  Tastemap.
                </span>{" "}
                Your definitive map of where to eat.
              </p>
              <p>The sample places are real London restaurants.</p>
            </div>
          </footer>
        </div>
      </StackedPanels>
    </main>
  );
}

function Scene({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 -z-10 overflow-hidden bg-[linear-gradient(to_bottom,var(--scene-sky-top),var(--scene-sky)_50%,var(--scene-haze)_88%,var(--color-bg-primary))] ${className}`}
    >
      {/* From 1024px the street rises beside the headline; below that it stays low, out of the text's
          way, standing on the line where the app picture begins. */}
      <Street className="tm-parallax-street absolute bottom-(--hero-overlap) left-0 h-[min(42rem,90%)] w-auto max-w-[40vw] lg:top-36 lg:bottom-auto lg:h-[34rem] lg:max-w-[30vw]" />
      <Street
        flip
        className="tm-parallax-street absolute right-0 bottom-(--hero-overlap) h-[min(42rem,90%)] w-auto max-w-[40vw] lg:top-36 lg:bottom-auto lg:h-[34rem] lg:max-w-[30vw]"
      />
    </div>
  );
}

/** A small label above a section heading. */
function Eyebrow({
  children,
  className = "mx-auto",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      className={`w-fit rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold tracking-wide text-primary uppercase ${className}`}
    >
      {children}
    </p>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="tm-scene relative isolate px-4 pt-4 pb-(--hero-overlap) sm:px-6"
    >
      <Scene />

      <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 rounded-full bg-(--scene-tree)/45 py-1.5 pr-1.5 pl-4 text-(--scene-ink) sm:pl-5 ring-1 ring-(--scene-ink)/20 backdrop-blur-md">
        <Link href="/" className="font-display text-xl font-semibold">
          Tastemap.
        </Link>
        <nav aria-label="On this page" className="hidden md:block">
          <ul className="flex gap-6 text-sm font-semibold">
            <li>
              <a href="#features" className="hover:underline">
                Features
              </a>
            </li>
            <li>
              <a href="#try" className="hover:underline">
                Try the ranking
              </a>
            </li>
            <li>
              <a href="#why" className="hover:underline">
                Why rank
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Account">
          <ul className="flex items-center gap-1">
            <li>
              <Link
                href="/sign-in"
                className="inline-flex h-10 items-center rounded-full px-2.5 text-sm font-semibold whitespace-nowrap hover:underline sm:px-4"
              >
                Sign in
              </Link>
            </li>
            <li>
              <Link
                href="/sign-up"
                className="inline-flex h-10 items-center rounded-full bg-(--scene-ink) px-3.5 text-sm font-semibold whitespace-nowrap text-(--scene-sky-top) transition-opacity hover:opacity-90 sm:px-4"
              >
                Sign up
              </Link>
            </li>
          </ul>
        </nav>
      </header>

      <div className="mx-auto grid max-w-3xl justify-items-center gap-6 pt-14 pb-12 text-center text-(--scene-ink) sm:pt-20 lg:pt-24">
        <h1
          id="hero-title"
          className="text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-semibold tracking-tight text-(--scene-ink)"
        >
          {/* Phones break before "to eat", wider screens before "where to eat":
              never a lone "eat" or a short last line. */}
          Your <em className="font-medium">definitive</em> map of{" "}
          <span className="sm:whitespace-nowrap">
            where <span className="whitespace-nowrap">to eat</span>
          </span>
        </h1>
        <p className="max-w-xl text-lg text-pretty">
          Pin every place you&apos;ve eaten and every place you want to try.
          Then rank them head to head, so your #3 really does beat your #4.
        </p>
        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link href="/sign-up" className={inkButton}>
            Sign up, it&apos;s free
          </Link>
          <Link href="/guest" className={paperButton}>
            Try as guest
          </Link>
        </div>
        <p className="text-sm">
          No account needed to try: {places.length} real London places,{" "}
          {rankedCount} already ranked.
        </p>
      </div>
    </section>
  );
}

/** Where a product page shows "trusted by" logos: the sample's own neighbourhoods. */
function Neighbourhoods() {
  return (
    <section
      aria-labelledby="areas-title"
      className="mx-auto w-full max-w-page px-4 pb-20 text-center sm:px-6"
    >
      <h2
        id="areas-title"
        className="mb-8 font-body text-sm font-semibold text-text-secondary"
      >
        Every pin is a real London place: {places.length} of them, across{" "}
        {areaCount} neighbourhoods
      </h2>
      <PlaceMarquee places={marqueePlaces} labelledBy="areas-title" />
    </section>
  );
}

function Features() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="mx-auto w-full max-w-5xl scroll-mt-6 px-4 py-16 sm:px-6 lg:py-24"
    >
      <div className="mb-12 grid gap-4 text-center">
        <Eyebrow>Inside Tastemap</Eyebrow>
        <h2
          id="features-title"
          className="text-[clamp(2rem,4vw,3rem)] leading-tight"
        >
          {/* Kept together, so a narrow screen breaks at the comma, not before "list". */}
          One map, <span className="whitespace-nowrap">one honest list</span>
        </h2>
        <p className="mx-auto max-w-xl text-lg">
          Where you&apos;ve been and where you&apos;re going, side by side, in
          an order you can actually trust.
        </p>
      </div>
      <FeatureCards />
    </section>
  );
}

/** The wedge, done rather than described: the real insertion rule, on the sample top ten. */
function TryIt() {
  return (
    <section
      id="try"
      aria-labelledby="try-title"
      className="tm-scene relative isolate scroll-mt-6 overflow-hidden px-4 pt-20 pb-28 sm:px-6 lg:pt-28 lg:pb-40"
    >
      {/* The same scene, fading in from the page and back out. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,var(--color-bg-primary),var(--scene-haze)_35%,var(--scene-haze)_70%,var(--color-bg-primary))]"
      >
        <Street className="absolute bottom-0 left-0 h-[60%] max-h-[26rem] w-auto opacity-80" />
        <Street
          flip
          className="absolute right-0 bottom-0 h-[60%] max-h-[26rem] w-auto opacity-80"
        />
      </div>
      <div className="mx-auto mb-10 grid max-w-2xl gap-4 text-center">
        <Eyebrow>Try it</Eyebrow>
        <h2
          id="try-title"
          className="text-[clamp(2rem,4vw,3rem)] leading-tight"
        >
          Which was better?
        </h2>
        <p className="text-lg text-text-primary">
          Say you&apos;ve just had dinner at {duelSubject.name}. A few questions
          slot it into the sample&apos;s top ten, and each answer halves
          what&apos;s left. Never been? Guess. Nothing is saved.
        </p>
        <p className="hidden text-sm text-text-primary pointer-fine:block">
          By keyboard: ← or 1 for the left, → or 2 for the right, 0 for too
          close to call.
        </p>
      </div>
      <div className="mx-auto max-w-xl">
        <LandingDuel subject={duelSubject} ranked={top10} />
      </div>
    </section>
  );
}

/** The sample in numbers. */
function Numbers() {
  const stats = [
    [String(places.length), "real London places in the sample"],
    [String(comparisons.length), "head-to-head answers behind its order"],
    ["~5", "questions to place a new spot among 30"],
    ["0", "star ratings"],
  ];
  return (
    <section
      aria-labelledby="numbers-title"
      className="mx-auto w-full max-w-page px-4 py-16 sm:px-6"
    >
      <h2 id="numbers-title" className="sr-only">
        The sample in numbers
      </h2>
      <dl className="grid grid-cols-2 gap-y-10 md:grid-cols-4">
        {stats.map(([value, label]) => (
          <div
            key={label}
            className="flex flex-col-reverse items-center gap-1 px-3 text-center"
          >
            <dt className="max-w-44 text-sm">{label}</dt>
            <dd className="font-display text-5xl font-semibold text-text-primary tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const REASONS: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Stars bunch up",
    text: "Most good meals end up on four stars, so the score stops telling them apart.",
    icon: (
      <polygon points="12 2.5 14.9 8.6 21.5 9.2 16.5 13.6 18 20.2 12 16.8 6 20.2 7.5 13.6 2.5 9.2 9.1 8.6" />
    ),
  },
  {
    title: "Comparing is easy",
    text: "You can’t say whether dinner was a 7 or an 8, but you know which place you’d go back to.",
    icon: (
      <>
        <rect x="3" y="5" width="7" height="14" rx="2" />
        <rect x="14" y="5" width="7" height="14" rx="2" />
      </>
    ),
  },
  {
    title: "The order means something",
    text: "Every rank was settled by a real choice, so your #3 really does beat your #4.",
    icon: <path d="M10 6h11M10 12h11M10 18h11M4 6h1M4 12h1M4 18h1" />,
  },
  {
    title: "Just yours",
    text: "No feed, no crowd, no reviews for strangers. Your notes, visits and photos stay private.",
    icon: (
      <>
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
      </>
    ),
  },
];

function Why() {
  return (
    <section
      id="why"
      aria-labelledby="why-title"
      className="mx-auto grid w-full max-w-page scroll-mt-6 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-16 lg:py-24"
    >
      {/* Centred while it sits above the reasons, like the other section intros; beside them from lg. */}
      <div className="grid content-start justify-items-center gap-5 text-center lg:justify-items-start lg:text-left">
        <Eyebrow className="">Why rank</Eyebrow>
        <h2
          id="why-title"
          className="text-[clamp(2rem,4vw,3rem)] leading-tight"
        >
          Why compare <span className="whitespace-nowrap">instead of rate?</span>
        </h2>
        <p className="max-w-md text-lg">
          Star ratings are useless for the one question that matters: where
          should we eat tonight? An honest order answers it.
        </p>
        <Link
          href="/guest"
          className="font-semibold text-primary underline underline-offset-2"
        >
          See the ranked London sample
        </Link>
      </div>
      <ul className="grid gap-3">
        {REASONS.map(({ title, text, icon }) => (
          <li
            key={title}
            className="flex gap-4 rounded-xl border border-border bg-surface p-5 shadow-sm"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-subtle text-primary">
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                {icon}
              </svg>
            </span>
            <div className="grid gap-1">
              <h3 className="font-body text-base font-semibold">{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Closing() {
  return (
    <section
      aria-labelledby="end-title"
      className="mx-auto w-full max-w-page px-4 pb-16 sm:px-6"
    >
      <div className="tm-scene relative isolate grid justify-items-center gap-6 overflow-hidden rounded-[2rem] px-6 pt-16 pb-32 text-center sm:pb-40">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,var(--scene-sky-top),var(--scene-sky))]"
        >
          <Street className="absolute bottom-0 left-0 h-[70%] w-auto" />
          <Street flip className="absolute right-0 bottom-0 h-[70%] w-auto" />
        </div>
        <h2
          id="end-title"
          className="max-w-2xl text-[clamp(2.25rem,5vw,3.75rem)] leading-tight text-(--scene-ink)"
        >
          Your <em className="font-medium">number one</em> is out there
        </h2>
        <p className="max-w-md text-lg text-(--scene-ink)">
          Start with the London sample, or with a map of your own.
        </p>
        <div className="flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
          <Link href="/sign-up" className={inkButton}>
            Sign up, it&apos;s free
          </Link>
          <Link href="/guest" className={paperButton}>
            Try as guest
          </Link>
        </div>
      </div>
    </section>
  );
}
