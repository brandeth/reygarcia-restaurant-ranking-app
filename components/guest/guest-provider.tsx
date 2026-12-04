"use client";

import { useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";

import { PlaceActionsContext, type PlaceActions } from "@/components/places/place-actions";
import { markBeen, moveToWant, removePlace, unrank } from "@/lib/places/guest-data";
import { markLeaving, today, updateGuest } from "@/lib/places/guest-store";

export const GUEST_BASE = "/guest";

/** The shared place components, pointed at this tab's guest map. */
export function GuestProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const actions = useMemo<PlaceActions>(
    () => ({
      base: GUEST_BASE,
      photos: false,
      markAsBeen: async (id) => {
        updateGuest((data) => markBeen(data, id, today()));
        return {};
      },
      moveToWant: async (id) => {
        updateGuest((data) => moveToWant(data, id));
        return {};
      },
      removeFromRanking: async (id) => {
        updateGuest((data) => unrank(data, id));
        return {};
      },
      deletePlace: async (id) => {
        // The sheet showing it closes first, so it never says "not found".
        markLeaving(id);
        router.push(GUEST_BASE, { scroll: false });
        updateGuest((data) => removePlace(data, id));
        return {};
      },
    }),
    [router],
  );

  return <PlaceActionsContext value={actions}>{children}</PlaceActionsContext>;
}
