import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { DB_SCHEMA, getSupabaseEnv } from "./env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Create one per request; never share it across requests.
 * With Cache Components on, call it inside a <Suspense> boundary (it reads cookies).
 */
export async function createClient() {
  // Supabase checks token expiry against the current time, so this must run at
  // request time: connection() stops prerendering (including runtime
  // prefetches, where cookies resolve but Date.now() is still guarded) before
  // the env check or any clock read happens.
  await connection();
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabaseEnv();

  return createServerClient(url, publishableKey, {
    db: { schema: DB_SCHEMA },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components can't set cookies. Safe to ignore: proxy.ts
          // refreshes the session on every request.
        }
      },
    },
  });
}
