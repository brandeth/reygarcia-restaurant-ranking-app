"use client";

import { useRef } from "react";

import { PRICE_OPTIONS } from "@/lib/places/options";
import type { PlaceStatus } from "@/lib/places/types";

/*
 * The place form's two radio groups. Both keep native radios (visually hidden)
 * for keyboard and screen-reader behaviour: Tab into the group, arrows choose.
 */

function Legend({ children, required }: { children: string; required?: boolean }) {
  return (
    <legend className="mb-1.5 text-sm font-semibold text-text-primary">
      {children}
      {required && (
        <span aria-hidden="true" className="font-normal text-text-tertiary">
          {" "}
          (required)
        </span>
      )}
    </legend>
  );
}

function FieldError({ id, error }: { id?: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} className="text-sm font-medium text-danger">
      {error}
    </p>
  );
}

const STAR = "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z";

const STATUS_OPTIONS = [
  {
    value: "want",
    label: "Want to try",
    description: "On your list",
    // Honey, as on the map: want-to-try pins are honey with a star.
    card: "has-checked:border-highlight has-checked:bg-highlight/15",
    badge: "bg-highlight text-on-highlight",
    check: "group-has-checked:border-highlight group-has-checked:bg-highlight group-has-checked:text-on-highlight",
    mark: (
      <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
        <path d={STAR} />
      </svg>
    ),
  },
  {
    value: "been",
    label: "Been here",
    description: "Rank it next",
    // Green with a dot, as on the map: a place you've been, not ranked yet.
    card: "has-checked:border-primary has-checked:bg-primary-subtle",
    badge: "bg-primary text-on-primary",
    check: "group-has-checked:border-primary group-has-checked:bg-primary group-has-checked:text-on-primary",
    mark: <span aria-hidden="true" className="size-2.5 rounded-full bg-current" />,
  },
] as const;

/** Want to try / Been here, as cards led by their map pin's colour and mark. */
export function StatusChoice({
  value,
  onChange,
  error,
}: {
  value: PlaceStatus;
  onChange: (value: PlaceStatus) => void;
  error?: string;
}) {
  const errorId = error ? "field-status-error" : undefined;
  return (
    <fieldset className="grid gap-1.5" aria-required aria-describedby={errorId} aria-invalid={error ? true : undefined}>
      <Legend required>Status</Legend>
      <div className="grid grid-cols-2 gap-2">
        {STATUS_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`group relative flex cursor-pointer flex-col items-start gap-2 rounded-lg border border-border-strong bg-surface p-3 transition-colors hover:border-text-tertiary has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary sm:flex-row sm:items-center sm:gap-3 motion-reduce:transition-none ${o.card}`}
          >
            <input
              type="radio"
              name="status"
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full ${o.badge}`}>
              {o.mark}
            </span>
            {/* Phones: badge above the text. From sm (the side sheet), side by side. */}
            <span className="grid min-w-0 flex-1 sm:pr-6">
              <span className="text-sm font-semibold text-text-primary">{o.label}</span>
              <span className="text-sm text-text-secondary">{o.description}</span>
            </span>
            <RadioMark className={o.check} />
          </label>
        ))}
      </div>
      <FieldError id={errorId} error={error} />
    </fieldset>
  );
}

/** A drawn radio in the card's corner: an empty ring, then a filled circle with a tick once chosen. */
function RadioMark({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-3 right-3 grid size-5 place-items-center rounded-full border-2 border-border-strong text-transparent ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </span>
  );
}

/**
 * £ to ££££ as one joined scale. Nothing chosen means "not sure" (the form
 * then sends no price, which saves as none); "Clear" goes back to that.
 */
export function PriceChoice({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  const labelId = "field-priceLevel-label";
  const errorId = error ? "field-priceLevel-error" : undefined;
  const unsetId = value ? undefined : "field-priceLevel-unset";
  const first = useRef<HTMLInputElement>(null);
  return (
    <div className="grid gap-1.5">
      {/* A labelled radiogroup rather than fieldset + legend, so "Clear" can share the label's line. */}
      <div className="flex min-h-5 items-center justify-between gap-2 text-sm">
        <span id={labelId} className="font-semibold text-text-primary">
          Price
        </span>
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange("");
              first.current?.focus();
            }}
            className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Clear<span className="sr-only"> price (not sure)</span>
          </button>
        ) : (
          <span id={unsetId} className="text-text-secondary">
            Not sure
          </span>
        )}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={[unsetId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? true : undefined}
        className="grid grid-cols-4 divide-x divide-border-strong overflow-hidden rounded-lg border border-border-strong bg-surface">
        {PRICE_OPTIONS.map((p, i) => (
          <label
            key={p.value}
            className="group relative grid cursor-pointer justify-items-center gap-0.5 px-1 py-2.5 text-text-primary transition-colors hover:bg-bg-secondary has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-2 has-focus-visible:-outline-offset-4 has-focus-visible:outline-current motion-reduce:transition-none"
          >
            <input
              ref={i === 0 ? first : undefined}
              type="radio"
              name="priceLevel"
              value={String(p.value)}
              checked={value === String(p.value)}
              onChange={() => onChange(String(p.value))}
              className="sr-only"
            />
            <span aria-hidden="true" className="font-display text-base leading-tight tracking-wide">
              {p.symbols}
            </span>
            <span className="text-xs whitespace-nowrap text-text-secondary group-has-checked:text-on-primary">
              {p.label}
              <span className="sr-only"> ({p.symbols})</span>
            </span>
          </label>
        ))}
      </div>
      <FieldError id={errorId} error={error} />
    </div>
  );
}
