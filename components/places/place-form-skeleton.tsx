/** Holds the sheet's shape while the form's data loads. */
export function PlaceFormSkeleton() {
  return (
    <div role="status" className="grid gap-5 px-6 pb-6">
      <span className="sr-only">Loading…</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-1.5" aria-hidden="true">
          <div className="h-4 w-24 rounded-sm bg-bg-tertiary" />
          <div className="h-11 rounded-md bg-bg-secondary" />
        </div>
      ))}
      <div className="h-56 rounded-lg bg-bg-secondary" aria-hidden="true" />
    </div>
  );
}
