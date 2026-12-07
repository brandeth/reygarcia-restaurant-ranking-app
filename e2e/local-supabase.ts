import { execSync } from "node:child_process";

import { createClient } from "@supabase/supabase-js";

// LOCAL Supabase only, as the account supabase/seed.sql creates (see .env.example).
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const TEST_EMAIL = process.env.LOCAL_TEST_EMAIL ?? "tester@tastemap.test";
export const TEST_PASSWORD = process.env.LOCAL_TEST_PASSWORD ?? "grove-test-2026";

const isLocal = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(SUPABASE_URL);

/** True when a local Supabase is configured and answering. */
export async function localSupabaseUp() {
  if (!isLocal || !SUPABASE_KEY) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_KEY } });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Delete the test account's places whose name matches (SQL `like`), as the
 * owner, so RLS applies and ranks close up through the usual trigger.
 */
export async function deleteTestPlaces(nameLike: string) {
  if (!(await localSupabaseUp())) return;
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false },
    db: { schema: "tastemap" },
  });
  const { error } = await supabase.auth.signInWithPassword({ email: TEST_EMAIL, password: TEST_PASSWORD });
  if (error) throw error;
  await supabase.from("places").delete().like("name", nameLike);
  await supabase.auth.signOut();
}

// ─── Throwaway accounts and auth emails (local stack only) ─────────────────

let localStatus: Record<string, string> | null = null;

/**
 * The local stack's own details (`supabase status`): the secret key for admin
 * clean-up and Mailpit's address. Never used against a hosted project.
 */
function stackStatus(): Record<string, string> {
  if (!isLocal) throw new Error("Refusing: NEXT_PUBLIC_SUPABASE_URL isn't a local Supabase.");
  if (!localStatus) {
    const out = execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    localStatus = JSON.parse(out.slice(out.indexOf("{"))) as Record<string, string>;
  }
  return localStatus;
}

/** Delete local auth users whose email matches; their places and comparisons cascade. */
export async function deleteUsersWhere(match: (email: string) => boolean) {
  if (!(await localSupabaseUp())) return;
  const status = stackStatus();
  const admin = createClient(SUPABASE_URL, status.SECRET_KEY ?? status.SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  for (const user of data.users) {
    if (user.email && match(user.email)) await admin.auth.admin.deleteUser(user.id);
  }
}

/**
 * The auth link in the newest email to `to` since `since` (sign-up
 * confirmation or password reset), read from Mailpit. Waits for it to arrive.
 */
export async function emailLink(to: string, since: Date, timeoutMs = 20_000): Promise<string> {
  const mailpit = stackStatus().MAILPIT_URL ?? "http://127.0.0.1:54324";
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const res = await fetch(`${mailpit}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages = [] } = (await res.json()) as { messages?: { ID: string; Created: string }[] };
    const fresh = messages.find((m) => new Date(m.Created) >= since);
    if (fresh) {
      const message = (await (await fetch(`${mailpit}/api/v1/message/${fresh.ID}`)).json()) as { HTML: string; Text: string };
      const link = (message.HTML.match(/href="([^"]*\/auth\/v1\/verify[^"]*)"/) ?? message.Text.match(/(\S*\/auth\/v1\/verify\S*)/))?.[1];
      if (link) return link.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No auth email for ${to} arrived within ${timeoutMs}ms.`);
}

/**
 * Follow an email's verify link as far as Supabase's redirect and return the
 * one-time `code` it hands back. The browser then opens the app's own
 * /auth/confirm with it, exactly where a click would land (the demo server's
 * port isn't on the local stack's redirect allow-list, so the redirect itself
 * would point at the wrong port).
 */
export async function codeFromEmailLink(link: string): Promise<string> {
  const res = await fetch(link, { redirect: "manual" });
  const location = res.headers.get("location") ?? "";
  const code = new URL(location, link).searchParams.get("code");
  if (!code) throw new Error(`The email link didn't return a code (redirected to ${location || "nowhere"}).`);
  return code;
}
