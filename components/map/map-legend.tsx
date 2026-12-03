/** What the pins mean: shape as well as colour. Hidden on phones to save map space. */
export function MapLegend() {
  return (
    <ul
      aria-label="Map legend"
      className="absolute top-4 right-4 z-[1000] hidden gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-semibold text-text-primary shadow-md lg:grid"
    >
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-full bg-primary font-display text-xs text-on-primary"
        >
          1
        </span>
        Been · ranked
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-full bg-highlight text-xs text-on-highlight"
        >
          ★
        </span>
        Want to try
      </li>
      <li className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="grid size-5 place-items-center rounded-full bg-[conic-gradient(var(--color-primary)_50%,var(--color-highlight)_0)] p-0.75"
        >
          <span className="size-full rounded-full bg-surface" />
        </span>
        Several places
      </li>
    </ul>
  );
}
