/**
 * Public Supabase settings. Both values are safe in the browser: the
 * publishable key only grants what Row Level Security allows.
 * Referenced as literal `process.env.NEXT_PUBLIC_*` so Next can inline them.
 */
export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is not configured. Copy .env.example to .env.local and set " +
        "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
    );
  }
  return { url, publishableKey };
}

/**
 * Tastemap's tables and functions live in their own Postgres schema, so the
 * app can share a Supabase project with other apps (see DEPLOY.md). Auth and
 * Storage don't use it: they're shared by every app in the project.
 */
export const DB_SCHEMA = "tastemap";

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
