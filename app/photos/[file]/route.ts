import { getCurrentUser } from "@/lib/auth";
import { PHOTO_BUCKET } from "@/lib/places/photos";
import { createClient } from "@/lib/supabase/server";

const FILE_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}(-thumb)?$/;

/**
 * Serves a place photo to its owner. The folder comes from the session, never
 * the URL, and Storage's own rules check it again. A fixed URL (unlike a signed
 * one) lets the browser keep the image between page loads.
 */
export async function GET(_request: Request, { params }: RouteContext<"/photos/[file]">) {
  const { file } = await params;
  const user = await getCurrentUser();
  if (!user || !FILE_PATTERN.test(file)) return notFound();

  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(`${user.id}/${file}.jpg`);
  if (error) return notFound();

  return new Response(data, {
    headers: {
      "Content-Type": "image/jpeg",
      // A changed photo gets a new name, so this never goes stale.
      "Cache-Control": "private, max-age=604800, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function notFound() {
  return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
}
