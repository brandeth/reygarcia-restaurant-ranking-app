import Link from "next/link";
import type { ReactNode } from "react";

import { Street } from "@/components/landing/street";
import { PlaceAvatar } from "@/components/places/place-avatar";
import { rankedPlaces } from "@/lib/places/guest-data";
import { sampleDataset } from "@/lib/places/sample-data";
import { Skyline } from "./skyline";

/*
 * The panel beside the auth forms: one per page, each showing what the page
 * leads to. Sign-in (and the password pages) show your ranking; sign-up shows
 * the question that builds it. From `lg` it's a rounded panel, sticky at full
 * height, beside the form; below that a short band above it.
 */

function Panel({ className, children }: { className: string; children: ReactNode }) {
  return (
    <header
      className={`relative isolate flex flex-col overflow-hidden rounded-[1.75rem] p-4 sm:p-6 lg:sticky lg:top-4 lg:h-[calc(100dvh-2rem)] lg:p-8 ${className}`}
    >
      {children}
    </header>
  );
}

const wordmark = "self-start font-display text-xl font-semibold";

const RANKED = rankedPlaces(sampleDataset.places);
const NUMBER_ONE = RANKED[0];
// Short names only, so the wall reads like the logo rows it stands in for.
const WALL = RANKED.filter((p) => p.name.length <= 10).slice(0, 8);

/*
 * Sign-in, after the developer's reference (a split sign-in whose panel is a
 * deep gradient with a soft glow, a big headline, a testimonial and a row of
 * logos). In our terms: the green sky with a glow in its corner, the value
 * proposition, a note from the sample's #1 in place of a testimonial
 * (labelled as the sample's, never a made-up person) and the sample's places
 * where the logos would go, with London's skyline (./skyline.tsx) as the
 * art: the developer asked for buildings. Below `lg` it's a band of
 * wordmark and skyline.
 */
export function WelcomePanel() {
  return (
    <Panel className="tm-scene bg-[radial-gradient(60%_45%_at_92%_8%,var(--scene-sky),transparent_70%),linear-gradient(to_bottom,var(--scene-sky-top),color-mix(in_oklch,var(--scene-sky-top)_65%,var(--scene-sky)))] aspect-[800/340] text-(--scene-ink) lg:aspect-auto lg:px-12 lg:pt-10 lg:pb-10">
      {/* The band (below `lg`): the wordmark over the skyline, sized to the
          drawing. The headline would sit on the buildings there, so it waits
          for `lg`; the form's own title is right below. */}
      <Skyline className="absolute inset-x-0 bottom-0 -z-10 h-auto w-full lg:hidden" />

      <Link href="/" className={wordmark}>
        Tastemap.
      </Link>

      <div className="mt-auto grid gap-10 lg:my-auto lg:max-w-[44rem] lg:gap-16">
        <p className="hidden font-display text-[clamp(1.75rem,3.4vw,4rem)] leading-[1.05] font-semibold tracking-tight text-balance lg:block">
          Your <em className="font-medium">definitive</em> map of{" "}
          <span className="whitespace-nowrap">where to eat</span>
        </p>

        <figure className="hidden gap-6 lg:grid">
          <blockquote className="relative pl-1 max-w-xl text-[clamp(1.125rem,1.5vw,1.625rem)] leading-relaxed text-pretty">
            <span aria-hidden="true" className="absolute -top-7 -left-1 font-display text-6xl leading-none opacity-60">
              &ldquo;
            </span>
            <p>{NUMBER_ONE.note.split(/(?<=[.!?])\s/)[0]}</p>
          </blockquote>
          <figcaption className="flex items-center gap-3">
            <PlaceAvatar place={NUMBER_ONE} />
            <span className="grid">
              <span className="font-semibold">
                {NUMBER_ONE.name}, ranked #{NUMBER_ONE.rank}
              </span>
              <span className="text-sm opacity-85">
                A note from the London sample · {NUMBER_ONE.area}, been {NUMBER_ONE.visits}&times;
              </span>
            </span>
          </figcaption>
        </figure>
      </div>

      {/* The skyline's front rooftops carry on down as this section's ground,
          so the list always sits on solid colour. Its top margin keeps room
          for the skyline above (about a third of the panel's width high). */}
      <div className="relative -mx-12 -mb-10 mt-[14vw] hidden gap-5 bg-(--scene-tree) px-12 pt-3 pb-10 lg:grid">
        <Skyline className="absolute bottom-[calc(100%-1px)] left-0 h-auto w-full" />
        <p className="flex items-center gap-4 text-xs font-semibold tracking-[0.18em] uppercase">
          {sampleDataset.places.length} places on the sample map
          <span aria-hidden="true" className="h-px flex-1 bg-(--scene-ink)/25" />
        </p>
        <ul aria-hidden="true" className="grid grid-cols-2 gap-x-6 gap-y-5 xl:grid-cols-3 2xl:grid-cols-4">
          {/* Two columns of names on a narrow panel, three, then four as it widens. */}
          {WALL.map((place, i) => (
            <li key={place.id} className={`min-w-0 items-center gap-2.5 opacity-90 ${i < 4 ? "flex" : i < 6 ? "hidden xl:flex" : "hidden 2xl:flex"}`}>
              <PlaceAvatar place={place} />
              <span className="truncate font-display text-lg font-semibold">{place.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

const byId = (id: string) => sampleDataset.places.find((p) => p.id === id)!;
const DUEL = [byId("padella"), byId("brat")];

/* Sign-up: the question that ranks a new place, over the landing page's street. */
export function DuelPanel() {
  return (
    <Panel className="tm-scene min-h-40 text-(--scene-ink) sm:min-h-64">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,var(--scene-sky-top),var(--scene-sky))]"
      >
        <Street className="absolute bottom-0 left-0 h-[85%] w-auto sm:h-[55%] lg:h-[34%]" />
        <Street flip className="absolute right-0 bottom-0 h-[85%] w-auto sm:h-[55%] lg:h-[34%]" />
      </div>

      <Link href="/" className={wordmark}>
        Tastemap.
      </Link>

      {/* Below `lg`: just the pair, in a line. */}
      <p
        aria-hidden="true"
        className="mt-auto flex items-center justify-center gap-2 self-center rounded-full bg-(--scene-tree)/50 p-1.5 text-sm font-semibold ring-1 ring-(--scene-ink)/20 backdrop-blur-md sm:mt-6 sm:mb-auto lg:hidden"
      >
        {DUEL.map((place, i) => (
          <span key={place.id} className="flex items-center gap-2">
            {i > 0 && <span className="px-1 font-normal opacity-85">or</span>}
            <span className="flex items-center gap-2 rounded-full bg-(--scene-ink)/10 py-1 pr-3 pl-1">
              <PlaceAvatar place={place} />
              {place.name}
            </span>
          </span>
        ))}
      </p>

      {/* From `lg`: the card itself, still, in the sky above the shops. */}
      <div className="my-auto hidden justify-items-center gap-6 pb-[20dvh] text-center lg:grid">
        <div
          aria-hidden="true"
          className="grid w-full max-w-md gap-5 rounded-xl bg-surface p-6 text-text-secondary shadow-lg xl:max-w-lg xl:gap-6 xl:p-8"
        >
          <div className="grid justify-items-center gap-2">
            <p className="text-xs font-semibold tracking-wide uppercase">Question 1 of up to 4</p>
            <p className="font-display text-[1.75rem] leading-tight font-semibold text-text-primary xl:text-[2rem]">
              Which was better?
            </p>
            <span className="flex w-36 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1 flex-1 rounded-full ${i < 1 ? "bg-primary" : "bg-border"}`} />
              ))}
            </span>
          </div>
          <div className="relative grid grid-cols-2 gap-4">
            {DUEL.map((place) => (
              <span
                key={place.id}
                className="grid justify-items-center gap-2 rounded-xl border border-border-strong bg-bg-secondary px-4 pt-6 pb-5 xl:pt-8 xl:pb-7"
              >
                <PlaceAvatar place={place} size="lg" />
                <span className="font-display text-xl leading-tight font-semibold text-text-primary xl:text-2xl">
                  {place.name}
                </span>
                <span className="text-sm">
                  {place.cuisine} · {place.area}
                </span>
              </span>
            ))}
            <span className="absolute top-1/2 left-1/2 grid size-9 -translate-1/2 place-items-center rounded-full border border-border-strong bg-surface text-xs font-semibold text-text-primary">
              or
            </span>
          </div>
          <span className="justify-self-center rounded-full border border-border-strong px-5 py-2 text-sm font-semibold text-text-primary">
            Too close to call
          </span>
        </div>
        <p className="max-w-sm text-lg text-pretty">
          A few quick questions place each new spot in your ranking. No stars, no scores.
        </p>
      </div>
    </Panel>
  );
}
