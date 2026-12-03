"use client";

import { useId, useMemo, useRef, useState, type ReactNode } from "react";

import { activeFilterCount, isFiltering, mostUsed, NO_FILTERS, type PlaceFilters } from "@/lib/places/filter";
import { PRICE_OPTIONS } from "@/lib/places/options";
import type { Place, PlaceStatus } from "@/lib/places/types";

type Props = {
  /** Every place: the choices come from what's actually on the map. */
  places: Place[];
  /** How many match right now. */
  shown: number;
  filters: PlaceFilters;
  onChange: (filters: PlaceFilters) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** On phones the list sheet grows to make room. */
  onSearchFocus: () => void;
};

const STATUSES: { value: PlaceStatus; label: string }[] = [
  { value: "been", label: "Been" },
  { value: "want", label: "Want to try" },
];

/** Show this many choices before "Show all". */
const CHIP_LIMIT = 12;

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** The one place to search and filter. It drives the list and the map together. */
export function FilterBar({ places, shown, filters, onChange, open, onOpenChange, onSearchFocus }: Props) {
  const id = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const count = activeFilterCount(filters);
  const filtering = isFiltering(filters);

  const cuisines = useMemo(() => mostUsed(places.map((p) => p.cuisine)), [places]);
  const tags = useMemo(() => mostUsed(places.flatMap((p) => p.tags)), [places]);

  function clearAll() {
    onChange(NO_FILTERS);
    // The button that did this is about to disappear. Not the search box:
    // focusing that would open a phone's keyboard.
    toggleRef.current?.focus();
  }

  return (
    // Above the tabs, whose background would cut off the focus ring.
    <div role="search" className="relative z-10 grid grid-cols-1 gap-2 pt-2">
      <div className="flex gap-2">
        <label htmlFor={`${id}-search`} className="sr-only">
          Search your places
        </label>
        <input
          id={`${id}-search`}
          type="search"
          value={filters.query}
          onChange={(e) => onChange({ ...filters, query: e.target.value })}
          onFocus={onSearchFocus}
          placeholder="Search your places"
          autoComplete="off"
          enterKeyHint="search"
          className="h-11 min-w-0 flex-1 rounded-full border border-border-strong bg-bg-secondary px-4 text-base text-text-primary placeholder:text-text-secondary"
        />
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => onOpenChange(!open)}
          className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold text-text-primary ${
            count > 0 ? "border-primary bg-primary-subtle" : "border-border-strong hover:bg-bg-tertiary"
          }`}
        >
          Filters
          {count > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs text-on-primary">
              {count}
              <span className="sr-only"> on</span>
            </span>
          )}
        </button>
      </div>

      {/* Always in the page, so screen readers hear it change (and clear). */}
      <div className={`flex items-center justify-between gap-3 text-sm ${filtering ? "" : "sr-only"}`}>
        <p role="status" className="font-semibold text-text-primary">
          Showing {filtering ? `${shown} of` : "all"} {places.length} {places.length === 1 ? "place" : "places"}
        </p>
        {filtering && (
          <button
            type="button"
            onClick={clearAll}
            className="h-9 shrink-0 rounded-full px-3 font-semibold text-primary hover:bg-bg-tertiary pointer-coarse:h-11"
          >
            Clear all
          </button>
        )}
      </div>

      <div id={`${id}-panel`} hidden={!open} className="pb-3">
        <div className="grid grid-cols-1 gap-4">
          <ChipGroup legend="Status">
            {STATUSES.map((s) => (
              <Chip
                key={s.value}
                pressed={filters.status === s.value}
                onClick={() => onChange({ ...filters, status: filters.status === s.value ? null : s.value })}
              >
                {s.label}
              </Chip>
            ))}
          </ChipGroup>
          <ChipGroup legend="Price">
            {PRICE_OPTIONS.map((p) => (
              <Chip
                key={p.value}
                pressed={filters.prices.includes(p.value)}
                onClick={() => onChange({ ...filters, prices: toggle(filters.prices, p.value) })}
              >
                <span aria-hidden="true">{p.symbols}</span>
                <span className="sr-only">{p.label}</span>
              </Chip>
            ))}
          </ChipGroup>
          <LongChipGroup
            legend="Cuisine"
            options={cuisines}
            selected={filters.cuisines}
            onToggle={(c) => onChange({ ...filters, cuisines: toggle(filters.cuisines, c) })}
          />
          {tags.length > 0 && (
            <LongChipGroup
              legend="Tags"
              hint="Shows places with every tag you pick."
              options={tags}
              selected={filters.tags}
              labelOf={(t) => t.replace(/-/g, " ")}
              onToggle={(t) => onChange({ ...filters, tags: toggle(filters.tags, t) })}
            />
          )}
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
              toggleRef.current?.focus();
            }}
            className="h-11 rounded-full bg-primary px-6 font-semibold text-on-primary hover:bg-primary-hover"
          >
            {shown === 0 ? "Close filters" : `Show ${shown} ${shown === 1 ? "place" : "places"}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function ChipGroup({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-sm font-semibold text-text-primary">
        {legend}
        {hint && <span className="font-normal text-text-secondary"> · {hint}</span>}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/** Starts with the most used choices, plus anything already picked. */
function LongChipGroup({
  legend,
  hint,
  options,
  selected,
  labelOf = (value) => value,
  onToggle,
}: {
  legend: string;
  hint?: string;
  options: string[];
  selected: string[];
  labelOf?: (value: string) => string;
  onToggle: (value: string) => void;
}) {
  const [all, setAll] = useState(false);
  // A picked value can outlive its last place (edited or deleted): keep it
  // visible so it can still be switched off.
  const known = [...options, ...selected.filter((s) => !options.includes(s))];
  const visible = all ? known : known.filter((value, i) => i < CHIP_LIMIT || selected.includes(value));

  return (
    <ChipGroup legend={legend} hint={hint}>
      {visible.map((value) => (
        <Chip key={value} pressed={selected.includes(value)} onClick={() => onToggle(value)}>
          {labelOf(value)}
        </Chip>
      ))}
      {options.length > CHIP_LIMIT && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="h-9 rounded-full px-3 text-sm font-semibold text-primary hover:bg-bg-tertiary pointer-coarse:h-11"
        >
          {all ? "Show fewer" : `Show all ${options.length}`}
          <span className="sr-only"> {legend.toLowerCase()} choices</span>
        </button>
      )}
    </ChipGroup>
  );
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors pointer-coarse:h-11 ${
        pressed
          ? "border-primary bg-primary text-on-primary"
          : "border-border-strong bg-bg-secondary text-text-primary hover:bg-bg-tertiary"
      }`}
    >
      {/* Not by colour alone. */}
      {pressed && <span aria-hidden="true">✓</span>}
      <span className="truncate">{children}</span>
    </button>
  );
}
