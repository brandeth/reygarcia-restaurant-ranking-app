"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";

type Props = {
  /** Cuisines to offer, most places first. */
  options: string[];
  /** The one picked, or null for all. */
  selected: string | null;
  onSelect: (cuisine: string | null) => void;
};

/** Room the arrow buttons and their fade take at each end, in px (matches scroll-px-16). */
const EDGE = 64;

/**
 * "All", then each cuisine: one at a time, always in view under the tabs, like
 * the design preview. A radio group, so it's one Tab stop and the arrow keys
 * move along it (and choose, as radios do). No scrollbar: an arrow button at
 * each end shows while there's more that way.
 */
export function CuisineRow({ options, selected, onSelect }: Props) {
  const rowRef = useRef<HTMLDivElement>(null);
  // A pick can outlive its last place in this tab (edited, deleted, or the
  // other tab): keep it in the row so it can still be seen and switched off.
  const choices: (string | null)[] = [
    null,
    ...options,
    ...(selected !== null && !options.includes(selected) ? [selected] : []),
  ];

  const hidden = options.length < 2 && selected === null; // Nothing to choose between.

  // Which ends have more to show, for the arrow buttons.
  const [more, setMore] = useState({ left: false, right: false });
  const measure = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const left = row.scrollLeft > 1;
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setMore((m) => (m.left === left && m.right === right ? m : { left, right }));
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, [measure, hidden]); // The row comes and goes with `hidden`.

  // Keep the picked chip in view and clear of the arrows, also when the
  // choices change (switching tabs swaps them under the same row, which would
  // keep its old scroll).
  const optionsKey = options.join("|");
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!row || !chip) return;
    const left = chip.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft + EDGE || left + chip.offsetWidth > row.scrollLeft + row.clientWidth - EDGE) {
      row.scrollTo({ left: Math.max(0, left - EDGE) });
    }
    measure();
  }, [selected, optionsKey, measure]);

  // Where a smooth scroll is headed, so quick clicks add up instead of each
  // restarting from wherever the last one had got to.
  const targetRef = useRef<number | null>(null);

  function scrollAlong(direction: -1 | 1) {
    const row = rowRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;
    const from = targetRef.current ?? row.scrollLeft;
    const to = Math.min(max, Math.max(0, from + direction * row.clientWidth * 0.7));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targetRef.current = reduceMotion ? null : to;
    row.scrollTo({ left: to, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function onScroll() {
    const row = rowRef.current;
    if (row && targetRef.current !== null && Math.abs(row.scrollLeft - targetRef.current) < 1) {
      targetRef.current = null; // Arrived.
    }
    measure();
  }

  function onKeyDown(event: KeyboardEvent) {
    const i = choices.indexOf(selected);
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown" ? (i + 1) % choices.length
      : event.key === "ArrowLeft" || event.key === "ArrowUp" ? (i - 1 + choices.length) % choices.length
      : event.key === "Home" ? 0
      : event.key === "End" ? choices.length - 1
      : null;
    if (next === null) return;
    event.preventDefault();
    targetRef.current = null; // Focus is about to scroll the row its own way.
    onSelect(choices[next]);
    rowRef.current?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  if (hidden) return null;

  return (
    <div className="relative -mx-2 sm:-mx-3">
      <div
        ref={rowRef}
        role="radiogroup"
        aria-label="Cuisine"
        onKeyDown={onKeyDown}
        onScroll={onScroll}
        // Scrolled some other way (a swipe, a focused chip): forget the target.
        onPointerDown={() => (targetRef.current = null)}
        // No scrollbar (the arrows stand in for it). scroll-px keeps a focused
        // chip clear of the arrows when the browser scrolls it into view.
        className="flex scroll-px-16 gap-2 overflow-x-auto px-3 py-2 [scrollbar-width:none] sm:px-4 [&::-webkit-scrollbar]:hidden"
      >
        {choices.map((cuisine) => {
          const checked = cuisine === selected;
          return (
            <button
              key={cuisine ?? "all"}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onSelect(cuisine)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap transition-colors pointer-coarse:h-11 ${
                checked
                  ? "border-primary bg-primary text-on-primary"
                  : "border-border bg-bg-secondary text-text-primary hover:bg-bg-tertiary"
              }`}
            >
              {/* Not by colour alone. */}
              {checked && <span aria-hidden="true">✓</span>}
              {cuisine ?? "All"}
            </button>
          );
        })}
      </div>
      {more.left && <ArrowButton side="left" onClick={() => scrollAlong(-1)} />}
      {more.right && <ArrowButton side="right" onClick={() => scrollAlong(1)} />}
    </div>
  );
}

/**
 * A pointer helper on a fade into the rail. Out of the Tab order and hidden
 * from assistive tech: by keyboard the arrow keys already move along the row
 * (and scroll it), so these would only add stops.
 */
function ArrowButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const left = side === "left";
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 flex items-center ${
        left
          ? "left-0 bg-linear-to-r from-surface from-60% to-transparent pr-5 pl-2 sm:pl-3"
          : "right-0 bg-linear-to-l from-surface from-60% to-transparent pr-2 pl-5 sm:pr-3"
      }`}
    >
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        onClick={onClick}
        className="pointer-events-auto grid size-9 place-items-center rounded-full border border-border-strong bg-surface text-text-primary shadow-sm hover:bg-bg-tertiary pointer-coarse:size-11"
      >
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d={left ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"} />
        </svg>
      </button>
    </div>
  );
}
