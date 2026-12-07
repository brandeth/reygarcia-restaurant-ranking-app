"use client";

import { createBrowserClient } from "@supabase/ssr";
import { DB_SCHEMA, getSupabaseEnv } from "./env";

/** Supabase client for Client Components. Session lives in cookies. */
export function createClient() {
  const { url, publishableKey } = getSupabaseEnv();
  return createBrowserClient(url, publishableKey, { db: { schema: DB_SCHEMA } });
}
