"use client";

import { useState, useTransition } from "react";

import { removeFromRanking } from "@/lib/places/actions";
import type { Place } from "@/lib/places/types";

/** Two steps, because getting back in means answering the questions again. */
export function RemoveFromRanking({ place }: { place: Place }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const quiet = "h-9 rounded-full px-3 text-sm font-semibold hover:bg-bg-tertiary disabled:opacity-70";

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${quiet} -ml-3 justify-self-start text-text-secondary`}>
        Remove from ranking
      </button>
    );
  }

  return (
    <div role="group" aria-label={`Remove ${place.name} from your ranking`} className="grid gap-1">
      <p className="m-0! text-sm text-text-secondary">
        Take it out of your ranking? It stays on your map.
      </p>
      <div className="-ml-3 flex gap-1">
        <button
          type="button"
          disabled={pending}
          className={`${quiet} text-danger`}
          onClick={() =>
            startTransition(async () => {
              const result = await removeFromRanking(place.id);
              setError(result.error);
              if (!result.error) setAsking(false);
            })
          }
        >
          {pending ? "Removing…" : "Remove"}
        </button>
        <button type="button" autoFocus className={`${quiet} text-text-primary`} onClick={() => setAsking(false)}>
          Keep it
        </button>
      </div>
      {error && (
        <p role="alert" className="m-0! text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
