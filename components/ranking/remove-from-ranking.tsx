"use client";

import { TwoStepButton } from "@/components/ui/two-step-button";
import { usePlaceActions } from "@/components/places/place-actions";
import type { Place } from "@/lib/places/types";

/** Two steps, because getting back in means answering the questions again. */
export function RemoveFromRanking({ place }: { place: Place }) {
  const { removeFromRanking } = usePlaceActions();
  return (
    <TwoStepButton
      label="Remove from ranking"
      groupLabel={`Remove ${place.name} from your ranking`}
      question="Take it out of your ranking? It stays on your map."
      confirmLabel="Remove"
      pendingLabel="Removing…"
      action={() => removeFromRanking(place.id)}
    />
  );
}
