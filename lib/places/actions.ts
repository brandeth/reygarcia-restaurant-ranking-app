"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { replayAnswers, type Answer } from "@/lib/ranking/insertion";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "./db";
import { deletePhotoFiles, readPhotoUpload, storePhoto } from "./photos";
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

function done(next = "/map"): never {
  revalidatePath("/map", "layout");
  redirect(next);
}

const PHOTO_FAILED = "We couldn't upload the photo, so nothing is saved yet. Try again, or remove the photo.";

function rankPath(id: string) {
  return `/map/places/${id}/rank`;
}

export async function createPlace(
  _prev: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  const { data, fieldErrors } = parsePlaceForm(formData);
  if (!data) return { fieldErrors };

  const { upload, error: photoError } = await readPhotoUpload(formData);
  if (photoError) return { fieldErrors: { photo: photoError } };

  const { user, supabase } = await authorizedClient();
  const photoPath = upload ? await storePhoto(supabase, user.id, upload) : null;
  if (upload && !photoPath) return { fieldErrors: { photo: PHOTO_FAILED } };

  const { data: created, error } = await supabase
    .from("places")
    .insert({ ...data, photo_path: photoPath })
    .select("id")
    .single<{ id: string }>();
  if (error) {
    await deletePhotoFiles(supabase, photoPath);
    return { error: "We couldn't save this place. Please try again." };
  }

  // Somewhere you've been goes straight into its first comparison.
  done(data.status === "been" ? rankPath(created.id) : "/map");
}

export async function updatePlace(
  id: string,
  backToDetails: boolean,
  _prev: PlaceFormState,
  formData: FormData,
): Promise<PlaceFormState> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { data, fieldErrors } = parsePlaceForm(formData);
  if (!data) return { fieldErrors };

  const { upload, error: photoError } = await readPhotoUpload(formData);
  if (photoError) return { fieldErrors: { photo: photoError } };

  const { user, supabase } = await authorizedClient();

  const { data: before } = await supabase
    .from("places")
    .select("status, photo_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle<{ status: string; photo_path: string | null }>();
  if (!before) return { error: "That place doesn't exist any more." };

  const newPhoto = upload ? await storePhoto(supabase, user.id, upload) : null;
  if (upload && !newPhoto) return { fieldErrors: { photo: PHOTO_FAILED } };
  const photoChanged = Boolean(newPhoto) || formData.has("removePhoto");

  // A ranked place has to leave the ranking before it can become want-to-try.
  if (data.status === "want") {
    const { error } = await supabase.rpc("unrank_place", { p_place_id: id });
    if (error) {
      await deletePhotoFiles(supabase, newPhoto);
      return { error: "We couldn't update this place. Please try again." };
    }
  }

  const { data: updated, error } = await supabase
    .from("places")
    .update(photoChanged ? { ...data, photo_path: newPhoto } : data)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error || !updated.length) {
    await deletePhotoFiles(supabase, newPhoto);
    return {
      error: error
        ? "We couldn't save your changes. Please try again."
        : "That place doesn't exist any more.",
    };
  }
  if (photoChanged) await deletePhotoFiles(supabase, before.photo_path);

  if (before.status === "want" && data.status === "been") {
    done(`${rankPath(id)}${backToDetails ? "?from=details" : ""}`);
  }
  done(backToDetails ? `/map/places/${id}` : "/map");
}

/** Adds, replaces or removes just the photo, from the place details. */
export async function changePlacePhoto(id: string, formData: FormData): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { upload, error: photoError } = await readPhotoUpload(formData);
  if (photoError) return { error: photoError };
  if (!upload && !formData.has("removePhoto")) return { error: "Choose a photo first." };

  const { user, supabase } = await authorizedClient();
  const { data: before } = await supabase
    .from("places")
    .select("photo_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle<{ photo_path: string | null }>();
  if (!before) return { error: "That place doesn't exist any more." };

  const path = upload ? await storePhoto(supabase, user.id, upload) : null;
  if (upload && !path) return { error: "We couldn't upload the photo. Please try again." };

  const { data: updated, error } = await supabase
    .from("places")
    .update({ photo_path: path })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error || !updated.length) {
    await deletePhotoFiles(supabase, path);
    return { error: "We couldn't save that change. Please try again." };
  }
  await deletePhotoFiles(supabase, before.photo_path);

  revalidatePath("/map", "layout");
  return {};
}

/** Quick "I've been" from the map: want → been. The caller then opens the ranking flow. */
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

/** been → want: leaves the ranking first, and visit details no longer apply. */
export async function moveToWant(id: string): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { user, supabase } = await authorizedClient();
  const { error: unrankError } = await supabase.rpc("unrank_place", { p_place_id: id });
  if (unrankError) return { error: "We couldn't update this place. Please try again." };
  const { error } = await supabase
    .from("places")
    .update({ status: "want", visits: 0, visited_on: null })
    .eq("id", id)
    .eq("user_id", user.id);
  // Refresh either way: it may already have left the ranking.
  revalidatePath("/map", "layout");
  return error ? { error: "We couldn't update this place. Please try again." } : {};
}

export async function deletePlace(id: string): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { user, supabase } = await authorizedClient();
  // The database closes the rank gap and removes its comparisons.
  const { data: deleted, error } = await supabase
    .from("places")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("photo_path")
    .returns<{ photo_path: string | null }[]>();
  if (error) return { error: "We couldn't delete this place. Please try again." };
  await deletePhotoFiles(supabase, deleted[0]?.photo_path);
  done();
}

/**
 * Places a been place from its head-to-head answers (first time or re-rank).
 * The rank is worked out here by replaying the answers against the current
 * ranking; the browser never sends a position. `stale` means the ranking has
 * changed since the questions were asked.
 */
export async function placeByAnswers(
  id: string,
  answers: Answer[],
): Promise<{ rank?: number; error?: string; stale?: boolean }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { user, supabase } = await authorizedClient();

  const { data: ranked, error: readError } = await supabase
    .from("places")
    .select("id")
    .eq("user_id", user.id)
    .not("rank", "is", null)
    .neq("id", id)
    .order("rank")
    .returns<{ id: string }[]>();
  if (readError) return { error: "We couldn't save this ranking. Your answers are safe: try again." };

  // Server Actions are public endpoints, so the shape is checked too.
  const step = Array.isArray(answers)
    ? replayAnswers(ranked.map((p) => p.id), answers)
    : null;
  if (!step?.done) {
    return { stale: true, error: "Your ranking has changed since you started, so the questions have to start again." };
  }

  const { error } = await supabase.rpc("set_place_rank", {
    p_place_id: id,
    p_rank: step.rank,
    p_comparisons: answers.map((answer) => ({
      a_id: id,
      b_id: answer.opponentId,
      result: answer.result === "win" ? "a" : answer.result === "loss" ? "b" : "tie",
    })),
  });
  if (error) return { error: "We couldn't save this ranking. Your answers are safe: try again." };

  revalidatePath("/map", "layout");
  return { rank: step.rank };
}

/** Takes a place out of the ranking but keeps it, and its comparisons. */
export async function removeFromRanking(id: string): Promise<{ error?: string }> {
  if (!UUID_PATTERN.test(id)) return { error: "That place doesn't exist." };
  const { supabase } = await authorizedClient();
  const { error } = await supabase.rpc("unrank_place", { p_place_id: id });
  if (error) return { error: "We couldn't update your ranking. Please try again." };
  revalidatePath("/map", "layout");
  return {};
}
