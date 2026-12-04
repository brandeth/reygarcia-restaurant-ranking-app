import { PlaceAvatar } from "@/components/places/place-avatar";
import { PriceMark } from "@/components/places/price-mark";
import { rankedPlaces } from "@/lib/places/guest-data";
import { sampleDataset } from "@/lib/places/sample-data";
import { hasLocation } from "@/lib/places/types";
import { LazyPreviewMap } from "./lazy-preview-map";
import { LondonMap } from "./london-map";

/*
 * The hero's picture: the app as it looks with the London sample, the ranked
 * rail beside the pin map. Built from the real data, not a screenshot, so it
 * stays sharp, follows the theme and costs no image. One image to assistive
 * tech: everything inside is presentational.
 */

const { places } = sampleDataset;
const top = rankedPlaces(places);
const wantCount = places.filter((p) => p.status === "want").length;
const located = places.filter(hasLocation);

export function AppPreview() {
  return (
    <div className="rounded-[1.75rem] bg-(--scene-ink)/20 p-1.5 shadow-lg ring-1 ring-(--scene-ink)/40 backdrop-blur-sm sm:p-2.5">
      <div
        role="img"
        aria-label={`The Tastemap app with the London sample: ${top.length} places ranked in a list beside a map of all ${places.length} pins.`}
        className="overflow-hidden rounded-[1.25rem] border border-border bg-bg-primary text-left"
      >
        {/* The app's header */}
        <div className="flex h-12 items-center justify-between gap-3 border-b border-border bg-surface px-4">
          <span className="font-display text-lg font-semibold text-text-primary">Tastemap.</span>
          <span className="hidden h-8 w-64 items-center gap-2 rounded-full border border-border bg-bg-primary px-3 text-xs md:flex">
            <SearchIcon /> Search your places
          </span>
          <span className="inline-flex h-8 items-center rounded-full bg-primary px-3 text-xs font-semibold text-on-primary">
            + Add a place
          </span>
        </div>

        <div className="grid sm:h-[30rem] sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] lg:h-[34rem] lg:grid-cols-[22rem_minmax(0,1fr)]">
          {/* The rail */}
          <div className="grid content-start gap-3 border-border p-4 sm:border-r">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2 py-0.5 font-semibold text-text-primary">
                <span className="size-1.5 rounded-full bg-primary" /> London
              </span>
              {places.length} places · {top.length} ranked
            </div>
            <span className="font-display text-2xl font-semibold text-text-primary">Your top tables</span>
            <div className="flex gap-5 border-b border-border text-sm font-semibold">
              <span className="border-b-2 border-primary pb-2 text-text-primary">Ranked ({top.length})</span>
              <span className="pb-2">Want to try ({wantCount})</span>
            </div>
            <ol className="grid gap-1.5">
              {top.slice(0, 5).map((place, i) => {
                const isTop = place.rank === 1;
                return (
                  <li
                    key={place.id}
                    className={`grid grid-cols-[1.75rem_auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-lg border px-2 py-1.5 ${
                      isTop ? "border-highlight/50 bg-highlight/15" : "border-transparent"
                    } ${i >= 3 ? "hidden sm:grid" : ""}`}
                  >
                    <span className="text-center font-display text-2xl font-semibold text-text-primary tabular-nums">
                      {place.rank}
                    </span>
                    <PlaceAvatar place={place} />
                    <span className="grid min-w-0">
                      <span className="truncate text-sm font-semibold text-text-primary">{place.name}</span>
                      <span className="truncate text-xs">
                        {place.cuisine} · {place.area}
                      </span>
                    </span>
                    <span className="grid justify-items-end gap-0.5">
                      <PriceMark level={place.priceLevel} className="text-xs" />
                      {isTop && (
                        <span className="text-[0.625rem] font-semibold tracking-wide text-on-highlight uppercase">
                          <span className="rounded-sm bg-highlight px-1 py-px">Top pick</span>
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* The map: first on phones, as in the app */}
          <div className="relative order-first h-64 border-b border-border bg-bg-secondary sm:order-none sm:h-auto sm:border-b-0">
            {/* The drawing stands in until the real map scrolls near and loads over it. */}
            <LondonMap id="tm-streets-preview" className="absolute inset-0 size-full" />
            <LazyPreviewMap places={located} focus="all" />
            <span className="absolute bottom-3 left-3 z-10 grid sm:top-3 sm:right-3 sm:bottom-auto sm:left-auto gap-1 rounded-lg border border-border bg-surface/95 px-3 py-2 text-xs font-semibold text-text-primary shadow-sm">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-primary" /> Been · ranked
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-highlight" /> Want to try
              </span>
            </span>
            <span className="absolute bottom-3 left-3 z-10 hidden overflow-hidden sm:grid rounded-md border border-border bg-surface text-sm font-semibold text-text-primary shadow-sm">
              <span className="grid size-7 place-items-center border-b border-border">+</span>
              <span className="grid size-7 place-items-center">−</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
