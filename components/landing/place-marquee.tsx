"use client";

import { useEffect, useRef } from "react";

import { PlaceAvatar } from "@/components/places/place-avatar";
import type { Place } from "@/lib/places/types";

export type MarqueePlace = Pick<Place, "id" | "name" | "area" | "cuisineGroup">;

/** Seconds per place: slow enough to read a name as it passes. */
const SECONDS_PER_PLACE = 3.5;
/** How long the strip takes to coast to a stop, or to get back up to speed. */
const EASE_MS = 900;

/**
 * The sample's places drawn the app's way (cuisine-tinted initial, name,
 * area), sliding past where a "trusted by" logo strip would go. Not logos:
 * the brand kit bundles none, and a restaurant's mark here would read as an
 * endorsement.
 *
 * Moving content needs a way to stop it (WCAG 2.2.2): it coasts to a stop
 * under the pointer and on focus (keyboard, or a tap on a touch screen), and
 * with reduced motion it stands still as a strip you scroll yourself.
 */
export function PlaceMarquee({
  places,
  labelledBy,
}: {
  places: MarqueePlace[];
  labelledBy: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);

  // CSS can only pause an animation outright, so ease its playback rate
  // instead: down to 0 while hovered or focused, back up to 1 after.
  useEffect(() => {
    const track = trackRef.current;
    const region = regionRef.current;
    if (!track || !region) return;
    let hovered = false;
    let focused = false;
    let frame = 0;

    function easeTo(target: number) {
      // No animation under reduced motion: nothing to ease.
      const animation = track!.getAnimations()[0];
      if (!animation) return;
      cancelAnimationFrame(frame);
      const from = animation.playbackRate;
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / EASE_MS);
        const eased = 1 - (1 - t) ** 3; // ease-out: quick at first, settling gently
        animation.playbackRate = from + (target - from) * eased;
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }
    const update = () => easeTo(hovered || focused ? 0 : 1);

    const enter = () => ((hovered = true), update());
    const leave = () => ((hovered = false), update());
    const focus = () => ((focused = true), update());
    const blur = () => ((focused = false), update());
    region.addEventListener("pointerenter", enter);
    region.addEventListener("pointerleave", leave);
    region.addEventListener("focus", focus);
    region.addEventListener("blur", blur);
    return () => {
      cancelAnimationFrame(frame);
      region.removeEventListener("pointerenter", enter);
      region.removeEventListener("pointerleave", leave);
      region.removeEventListener("focus", focus);
      region.removeEventListener("blur", blur);
    };
  }, []);

  return (
    // The focus ring goes on a wrapper: the edge fade would mask it away.
    <div className="w-full min-w-0 rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-primary">
      <div
        ref={regionRef}
        role="region"
        aria-labelledby={labelledBy}
        // Focusable, so keyboard and touch users can stop it and, with
        // reduced motion, scroll it.
        tabIndex={0}
        className="overflow-hidden outline-none [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-x-auto"
      >
        <div
          ref={trackRef}
          // After the class's animation shorthand, so it wins.
          style={{ animationDuration: `${places.length * SECONDS_PER_PLACE}s` }}
          className="flex w-max animate-marquee motion-reduce:animate-none"
        >
          <PlaceList places={places} />
          {/* The second copy only completes the loop. */}
          <PlaceList places={places} hidden />
        </div>
      </div>
    </div>
  );
}

function PlaceList({
  places,
  hidden = false,
}: {
  places: MarqueePlace[];
  hidden?: boolean;
}) {
  return (
    <ul
      role="list"
      aria-hidden={hidden || undefined}
      className={`flex shrink-0 items-center ${hidden ? "motion-reduce:hidden" : ""}`}
    >
      {places.map((place) => (
        <li key={place.id} className="flex items-center gap-3 px-6 sm:px-8">
          <PlaceAvatar place={{ ...place, photo: null }} />
          <span className="grid text-left">
            <span className="font-display text-xl leading-tight font-semibold whitespace-nowrap text-text-primary">
              {place.name}
            </span>
            <span className="text-sm whitespace-nowrap text-text-secondary">
              {place.area}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
