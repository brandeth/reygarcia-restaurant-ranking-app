"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "./db";
import { parsePlaceForm, type PlaceFieldErrors } from "./validation";

export type PlaceFormState = {
  error?: string;
  fieldErrors?: PlaceFieldErrors;
};

/** Every action re-checks the session itself; proxy.ts is only optimistic. */
async function authorizedClient() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/map");
  return { user, supabase: await createClient() };
}

function done(): never {
  revalidatePath("/map", "layout");
  redirect("/map");
}

export async function createPlace(
  _prev: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  const { data, fieldErrors } = parsePlaceForm(formData);
  if (!data) return { fieldErrors };

  const { supabase } = await authorizedClient();
  const { error } = await supabase.from("places").insert(data);
  if (error) return { error: "We couldn't save this place. Please try again." };

  done();
}

export async function updatePlace(
  id: string,
  _prev: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { data, fieldErrors } = parsePlaceForm(formData);
  if (!data) return { fieldErrors };

  const { user, supabase } = await authorizedClient();

  // A ranked place has to leave the ranking before it can become want-to-try.
  if (data.status === "want") {
    const { error } = await supabase.rpc("unrank_place", { p_place_id: id });
    if (error) return { error: "We couldn't update this place. Please try again." };
  }

  const { data: updated, error } = await supabase
    .from("places")
    .update(data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error) return { error: "We couldn't save your changes. Please try again." };
  if (!updated?.length) return { error: "That place doesn't exist any more." };

  done();
}

/** Quick "I've been" from the map: want → been (ranking comes in the next step). */
export async function markAsBeen(id: string): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { user, supabase } = await authorizedClient();
  const { error } = await supabase
    .from("places")
    .update({ status: "been", visits: 1, visited_on: new Date().toISOString().slice(0, 10) })
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("status", "want");
  if (error) return { error: "We couldn't update this place. Please try again." };
  revalidatePath("/map", "layout");
  return {};
}

export async function deletePlace(id: string): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { user, supabase } = await authorizedClient();
  // The database closes the rank gap and removes its comparisons.
  const { error } = await supabase.from("places").delete().eq("id", id).eq("user_id", user.id);
  if (error) return { error: "We couldn't delete this place. Please try again." };
  done();
}
