"use client";

import { createContext, use } from "react";

import { deletePlace, markAsBeen, moveToWant, removeFromRanking } from "@/lib/places/actions";

type Result = Promise<{ error?: string }>;

/**
 * What the shared components (rows, popups, details, the delete dialog) do
 * when acted on, and where their links point. Signed-in maps use the Server
 * Actions under /map; guest mode swaps in its own under /guest.
 */
export type PlaceActions = {
  /** "/map" or "/guest": every place link starts here. */
  base: string;
  /** Photos are stored for accounts only. */
  photos: boolean;
  markAsBeen: (id: string) => Result;
  moveToWant: (id: string) => Result;
  removeFromRanking: (id: string) => Result;
  /** Also closes whatever sheet showed the place. */
  deletePlace: (id: string) => Result;
};

const signedIn: PlaceActions = {
  base: "/map",
  photos: true,
  markAsBeen,
  moveToWant,
  removeFromRanking,
  deletePlace,
};

export const PlaceActionsContext = createContext<PlaceActions>(signedIn);

export function usePlaceActions() {
  return use(PlaceActionsContext);
}
