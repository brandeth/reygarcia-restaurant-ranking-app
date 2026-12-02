/** Placeholder with the form's footprint while search params resolve. */
export function FormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div className="grid gap-5" aria-hidden="true">
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} className="grid gap-1.5">
          <div className="h-4 w-20 rounded-sm bg-bg-tertiary" />
          <div className="h-11 rounded-md bg-bg-secondary" />
        </div>
      ))}
      <div className="h-11 rounded-full bg-bg-tertiary" />
    </div>
  );
}
