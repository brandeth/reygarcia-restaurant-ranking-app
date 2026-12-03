import "server-only";

import type { createClient } from "@/lib/supabase/server";
import { MAX_PHOTO_BYTES } from "./photo-limits";

type Supabase = Awaited<ReturnType<typeof createClient>>;
type PhotoUpload = { photo: Blob; thumb: Blob };

export const PHOTO_BUCKET = "place-photos";

/** <user id>/<photo id>.jpg → the app route that serves it to its owner. */
export function photoUrl(path: string): string {
  return `/photos/${path.slice(path.lastIndexOf("/") + 1).replace(/\.jpg$/, "")}`;
}

function thumbPath(path: string) {
  return path.replace(/\.jpg$/, "-thumb.jpg");
}

/** Reads the photo fields of a form. The browser's word for the type isn't enough. */
export async function readPhotoUpload(formData: FormData): Promise<{ upload?: PhotoUpload; error?: string }> {
  const photo = formData.get("photo");
  const thumb = formData.get("photoThumb");
  if (photo === null && thumb === null) return {};
  if (!(await isSmallJpeg(photo)) || !(await isSmallJpeg(thumb))) {
    return { error: "That photo can't be used. Try a different one." };
  }
  return { upload: { photo: photo as Blob, thumb: thumb as Blob } };
}

async function isSmallJpeg(value: FormDataEntryValue | null): Promise<boolean> {
  if (!(value instanceof Blob) || value.size === 0 || value.size > MAX_PHOTO_BYTES) return false;
  const [a, b, c] = new Uint8Array(await value.slice(0, 3).arrayBuffer());
  return a === 0xff && b === 0xd8 && c === 0xff;
}

/** Stores both sizes under a new name; null if either fails. */
export async function storePhoto(
  supabase: Supabase,
  userId: string,
  { photo, thumb }: PhotoUpload,
): Promise<string | null> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`;
  const bucket = supabase.storage.from(PHOTO_BUCKET);
  const options = { contentType: "image/jpeg" };
  const results = await Promise.all([
    bucket.upload(path, photo, options),
    bucket.upload(thumbPath(path), thumb, options),
  ]);
  if (!results.some((r) => r.error)) return path;
  await deletePhotoFiles(supabase, path);
  return null;
}

/** Best effort: a leftover file is private and harmless, so it never blocks the user. */
export async function deletePhotoFiles(supabase: Supabase, path: string | null | undefined) {
  if (!path) return;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path, thumbPath(path)]);
  if (error) console.error("Couldn't delete a place photo:", error.message);
}
