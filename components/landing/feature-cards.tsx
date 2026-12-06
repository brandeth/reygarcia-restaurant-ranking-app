import type { ReactNode } from "react";

import { PlaceAvatar } from "@/components/places/place-avatar";
import { mostUsed } from "@/lib/places/filter";
import { rankedPlaces } from "@/lib/places/guest-data";
import { sampleDataset } from "@/lib/places/sample-data";
import { hasLocation, type Place } from "@/lib/places/types";
import { LazyPreviewMap } from "./lazy-preview-map";
import { LondonMap } from "./london-map";

/*
 * What's inside, as cards: each one opens with a small piece of the real UI
 * (drawn from the sample) above its title. The pieces are pictures, hidden
 * from assistive tech; the title and text carry the meaning.
 */

const { places } = sampleDataset;
const byId = (id: string) => places.find((p) => p.id === id)!;
const top = rankedPlaces(places)[0];
const located = places.filter(hasLocation);
const wants = places.filter((p) => p.status === "want").slice(0, 3);
// The app's ranked-tab cuisine row: commonest first (the row fades past these).
const cuisines = mostUsed(places.filter((p) => p.status === "been").map((p) => p.cuisine)).slice(0, 6);
// One picked, with its real count, as the app would show it.
const picked = cuisines[1];
const pickedCount = places.filter((p) => p.cuisine === picked).length;

const FEATURES: { title: string; text: string; picture: ReactNode }[] = [
  {
    title: "Every place on one map",
    text: "Every place you’ve eaten and every one you’re itching to try, pinned together. Pick a pin and its row lights up in the list.",
    picture: <MapPicture />,
  },
  {
    title: "Ranked head to head",
    text: "No stars. A new place earns its spot in a few “which was better?” questions, so your #3 really does beat your #4.",
    picture: <DuelPicture a={byId("gymkhana")} b={byId("dishoom-covent-garden")} />,
  },
  {
    title: "A list of places to try",
    text: "Save the places friends rave about. When you finally go, one tap marks it as been and asks where it ranks.",
    picture: <WantPicture />,
  },
  {
    title: "Find the right place fast",
    text: "Search and filter by cuisine, price or tag. The map and the list narrow down together, with a live count.",
    picture: <FilterPicture />,
  },
];

export function FeatureCards() {
  return (
    <ul className="grid gap-5 sm:grid-cols-2">
      {FEATURES.map(({ title, text, picture }) => (
        <li key={title} className="grid content-start gap-5 rounded-xl border border-border bg-surface p-2.5 shadow-sm">
          <div
            aria-hidden="true"
            className="relative grid h-52 place-items-center overflow-hidden rounded-lg border border-border bg-bg-secondary px-4"
          >
            {picture}
          </div>
          <div className="grid gap-2 px-3 pb-4">
            <h3 className="text-xl">{title}</h3>
            <p>{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function MapPicture() {
  return (
    <>
      <LondonMap id="tm-streets-feature" className="absolute inset-0 size-full" />
      <LazyPreviewMap places={located} focus={top.id} />
      <span className="absolute top-4 left-4 z-10 flex items-center gap-2.5 rounded-lg border border-border bg-surface py-2 pr-4 pl-2 shadow-md">
        <PlaceAvatar place={top} />
        <span className="grid">
          <span className="text-sm font-semibold text-text-primary">
            #{top.rank} {top.name}
          </span>
          <span className="text-xs">
            {top.cuisine} · {top.area}
          </span>
        </span>
      </span>
    </>
  );
}

function DuelPicture({ a, b }: { a: Place; b: Place }) {
  return (
    <span className="grid w-full max-w-sm gap-3">
      <span className="text-center font-display text-xl font-semibold text-text-primary">Which was better?</span>
      <span className="grid grid-cols-2 gap-2.5">
        {[a, b].map((place, i) => (
          <span
            key={place.id}
            className={`grid justify-items-center gap-1.5 rounded-lg border bg-surface px-2 py-3 text-center ${
              i === 0 ? "border-primary ring-2 ring-primary/30" : "border-border-strong"
            }`}
          >
            <PlaceAvatar place={place} />
            <span className="text-sm font-semibold text-text-primary">{place.name}</span>
          </span>
        ))}
      </span>
      <span className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < 2 ? "bg-primary" : "bg-border"}`} />
        ))}
      </span>
    </span>
  );
}

function WantPicture() {
  return (
    <span className="grid w-full max-w-sm gap-2">
      {wants.map((place, i) => (
        <span
          key={place.id}
          className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 shadow-sm"
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-highlight text-xs text-on-highlight">
            ★
          </span>
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-sm font-semibold text-text-primary">{place.name}</span>
            <span className="truncate text-xs">{place.area}</span>
          </span>
          {i === 0 && (
            <span className="rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary">I’ve been</span>
          )}
        </span>
      ))}
    </span>
  );
}

function FilterPicture() {
  return (
    <span className="grid w-full max-w-sm gap-3">
      {/* As in the app: search beside Filters, then the cuisine row. */}
      <span className="flex gap-2">
        <span className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full border border-border bg-surface px-3 text-sm">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="truncate">Search your places</span>
        </span>
        <span className="flex h-9 shrink-0 items-center rounded-full border border-border-strong bg-surface px-3 text-sm font-semibold text-text-primary">
          Filters
        </span>
      </span>
      <span className="flex gap-1.5 overflow-hidden [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]">
        {["All", ...cuisines].map((cuisine) =>
          cuisine === picked ? (
            <span
              key={cuisine}
              className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-semibold whitespace-nowrap text-on-primary"
            >
              ✓ {cuisine}
            </span>
          ) : (
            <span
              key={cuisine}
              className="shrink-0 rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold whitespace-nowrap text-text-primary"
            >
              {cuisine}
            </span>
          ),
        )}
      </span>
      <span className="text-sm font-semibold text-text-primary">
        Showing {pickedCount} of {places.length} places
      </span>
    </span>
  );
}
