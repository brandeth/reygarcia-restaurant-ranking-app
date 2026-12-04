"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * How many times longer the cover takes than a plain scroll would: at 2.5 the
 * app picture rises over the headline at 40% of the scroll speed.
 */
const SLOWDOWN = 2.5;

/**
 * The hero's hand-over (after GSAP's "pinned panels with overscroll" demo,
 * without GSAP). Two children with `data-panel`: the intro (headline,
 * buttons, street) and everything from the app picture down, which overlaps
 * it. The intro scrolls until its bottom reaches the bottom of the window,
 * then holds at full size and fades into the green behind while the picture
 * slides up over it, slower than the scroll, so the hand-over is gradual.
 *
 * The motion is scroll-driven CSS (globals.css, `.tm-cover`): it runs off the
 * main thread, so the picture never lags the scroll. This script only
 * measures where the hand-over starts and ends and passes that in as custom
 * properties. Slowing the picture adds scroll length, which an empty spacer
 * after it supplies (covered by the picture itself). Browsers without scroll
 * timelines, and anyone who asks for reduced motion, get a plain page.
 */
export function StackedPanels({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const [intro, rest] = root.querySelectorAll<HTMLElement>(":scope > [data-panel]");
    if (!intro || !rest) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const supported = CSS.supports("animation-timeline: scroll()");
    let pinAt = 0;

    function measure() {
      // Measure the plain flow: nothing stuck, nothing moved.
      delete root!.dataset.ready;
      if (reduced.matches || !supported) return;
      const vh = window.innerHeight;
      const top = Math.min(0, vh - intro.offsetHeight);
      pinAt = intro.getBoundingClientRect().top + window.scrollY - top;
      // Where the picture's top is, on screen, when the intro pins: the
      // distance a plain scroll would take to cover it.
      const distance = Math.max(1, rest.getBoundingClientRect().top + window.scrollY - pinAt);
      const style = root!.style;
      style.setProperty("--cover-top", `${top}px`);
      style.setProperty("--cover-start", `${pinAt}px`);
      style.setProperty("--cover-end", `${pinAt + distance * SLOWDOWN}px`);
      style.setProperty("--cover-extra", `${distance * (SLOWDOWN - 1)}px`);
      root!.dataset.ready = "";
    }

    // Tabbing (or Shift+Tabbing) back into the covered intro: scroll back to
    // where it's fully in view, then let the focused element into view.
    const onFocus = (event: FocusEvent) => {
      if (root.dataset.ready === undefined || !intro.contains(event.target as Node)) return;
      if (window.scrollY <= pinAt + 1) return;
      requestAnimationFrame(() => {
        window.scrollTo({ top: pinAt, behavior: "instant" });
        (event.target as HTMLElement).scrollIntoView({ block: "nearest", behavior: "instant" });
      });
    };

    const observer = new ResizeObserver(measure);
    observer.observe(intro);
    observer.observe(rest);
    window.addEventListener("resize", measure);
    reduced.addEventListener("change", measure);
    root.addEventListener("focusin", onFocus);
    measure();

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
      reduced.removeEventListener("change", measure);
      root.removeEventListener("focusin", onFocus);
      delete root.dataset.ready;
    };
  }, []);

  return (
    // The green behind the panels, seen as the intro fades.
    <div ref={ref} className="tm-scene tm-cover bg-(--scene-sky-top)">
      {children}
      {/* The extra scroll length the slower picture needs; the picture covers it. */}
      <div aria-hidden="true" className="tm-cover-spacer" />
    </div>
  );
}
