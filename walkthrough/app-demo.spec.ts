import { expect, test, type Page } from "@playwright/test";
import {
  codeFromEmailLink,
  deleteTestPlaces,
  deleteUsersWhere,
  emailLink,
  localSupabaseUp,
  TEST_EMAIL,
  TEST_PASSWORD,
} from "../e2e/local-supabase";
import { caption, chapter, hold, pick, startRecording, stopRecording, type } from "./director";
import { guestStory } from "./stories";

/**
 * One continuous, narrated video of the app itself (no landing page): guest
 * mode, then creating an account (confirm email, first place, forgotten
 * password), then a signed-in map with history (the seeded London account).
 * `npm run demo:app` → videos/tastemap-app-demo.webm
 *
 * Needs local Supabase (`npx supabase start`). It signs up a throwaway
 * demo+…@tastemap.test account and deletes it afterwards, and adds one place
 * to the seeded account and deletes that too; the seeded ranking isn't changed.
 */

const OUTPUT = "videos/tastemap-app-demo.webm";
const DEMO_PLACE = "The Corner Kitchen";
const isDemoUser = (email: string) => /^demo\+\d+@tastemap\.test$/.test(email);

test.setTimeout(20 * 60_000);

test("Tastemap app demo", async ({ page }) => {
  test.skip(!(await localSupabaseUp()), "Needs local Supabase: npx supabase start");
  await deleteUsersWhere(isDemoUser); // Leftovers from a run that failed.
  await deleteTestPlaces(DEMO_PLACE);

  await page.goto("/guest");
  await startRecording(page, OUTPUT);
  try {
    await test.step("guest", async () => {
      await chapter(page, "Tastemap", "Your definitive map of where to eat. Here as a guest: 32 real London places, 14 already ranked.", 3500);
      await guestStory(page);
    });
    await test.step("signUp", () => signUp(page));
    await test.step("signedIn", () => signedIn(page));
    await chapter(page, "Tastemap.", "Your definitive map of where to eat. Try it as a guest, no account needed.", 4500);
  } finally {
    await stopRecording(page);
    await deleteUsersWhere(isDemoUser);
    await deleteTestPlaces(DEMO_PLACE);
  }
});

// ─── Story ────────────────────────────────────────────────────────────────

async function signUp(page: Page) {
  const email = `demo+${Date.now()}@tastemap.test`;
  const password = "grove-demo-2026";

  await chapter(page, "Make it yours", "Sign up and your map is saved to your account, private to you.", 3200);
  await pick(page.getByRole("link", { name: "Sign up" }).first());
  await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();
  await hold(page, 1500);
  await type(page.getByLabel("Email"), email);
  await type(page.getByRole("textbox", { name: "Password", exact: true }), password);
  const sentAt = new Date(Date.now() - 2000);
  await pick(page.getByRole("button", { name: "Create account" }));
  await expect(page.getByText(/for a link to confirm your account/)).toBeVisible();
  await caption(page, "A confirmation link is on its way to the inbox.", 3500);
  await hold(page, 3500);

  // The email is real (local Supabase sends it to Mailpit); follow its link.
  const code = await codeFromEmailLink(await emailLink(email, sentAt));
  await caption(page, "Link clicked: the account is confirmed.", 3000);
  await page.goto(`/auth/confirm?code=${encodeURIComponent(code)}&next=/map`);
  await expect(page.getByRole("heading", { name: "Your map is waiting" })).toBeVisible();
  await hold(page, 3000);

  await caption(page, "A new map starts empty. The first place you've been goes straight to #1.", 4000);
  await pick(page.getByRole("link", { name: "Add your first place" }));
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByLabel("Name")).toBeVisible();
  await type(sheet.getByLabel("Name"), "Little Kitchen");
  await type(sheet.getByLabel("Cuisine", { exact: true }), "Italian");
  await type(sheet.getByLabel("Known for"), "Fresh pasta");
  await pick(sheet.getByText("Been here"));
  await pick(sheet.getByRole("button", { name: "Save place" }));
  await expect(page.getByRole("heading", { name: "Your first ranked place" })).toBeVisible();
  await caption(page, "No questions yet: there's nothing to compare it with, so it starts at #1.", 3500);
  await hold(page, 3500);
  await pick(page.getByRole("button", { name: "Put it at #1" }));
  await expect(page.getByRole("heading", { name: "Little Kitchen is your #1" })).toBeVisible();
  await hold(page, 3000);
  await pick(page.getByRole("link", { name: "Done" }).or(page.getByRole("button", { name: "Done" })));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 2000);

  // Forgot the password later? Signed out here without the round trip home.
  await chapter(page, "Forgot your password?", "A reset link by email, and you're back in.", 3000);
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await hold(page, 1200);
  await pick(page.getByRole("link", { name: "Forgot your password?" }));
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  await type(page.getByLabel("Email"), email);
  const resetAt = new Date(Date.now() - 2000);
  await pick(page.getByRole("button", { name: "Send reset link" }));
  await expect(page.getByText(/a reset link is on its way/)).toBeVisible();
  await caption(page, "The same message whether or not the email has an account.", 3500);
  await hold(page, 3500);

  const resetCode = await codeFromEmailLink(await emailLink(email, resetAt));
  await caption(page, "Reset link clicked.", 2500);
  await page.goto(`/auth/confirm?code=${encodeURIComponent(resetCode)}&next=/update-password`);
  await expect(page.getByRole("button", { name: "Save new password" })).toBeVisible();
  await hold(page, 1500);
  await type(page.getByRole("textbox", { name: "New password", exact: true }), "grove-demo-2027");
  await type(page.getByRole("textbox", { name: "Confirm new password" }), "grove-demo-2027");
  await pick(page.getByRole("button", { name: "Save new password" }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible().catch(() => {});
  await caption(page, "Back in, with Little Kitchen still at #1.", 3000);
  await hold(page, 3000);
}

async function signedIn(page: Page) {
  await chapter(page, "A map with history", "Signed in as a London regular: 32 places, 14 ranked head to head.", 3500);
  await page.context().clearCookies();
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await type(page.getByLabel("Email"), TEST_EMAIL);
  await type(page.getByRole("textbox", { name: "Password", exact: true }), TEST_PASSWORD);
  await pick(page.getByRole("button", { name: "Sign in", exact: true }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  await hold(page, 2000);

  // Add and rank by keyboard.
  await caption(page, "A new place you've been goes straight into the questions.", 3500);
  await pick(page.getByRole("link", { name: "Add a place" }));
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByLabel("Name")).toBeVisible();
  await type(sheet.getByLabel("Name"), DEMO_PLACE);
  await type(sheet.getByLabel("Cuisine", { exact: true }), "British");
  await type(sheet.getByLabel("Known for"), "Sunday roast");
  await pick(sheet.getByText("Been here"));
  await pick(sheet.getByRole("button", { name: "Save place" }));
  await expect(page).toHaveURL(/\/rank$/);
  await hold(page, 1500);
  await caption(page, "All by keyboard: ← and → choose, 0 is too close to call.", 4000);
  await hold(page, 2500);
  const result = page.getByRole("heading", { name: new RegExp(`^${DEMO_PLACE} is your #\\d+`) });
  for (const [i, key] of ["ArrowRight", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"].entries()) {
    await page.keyboard.press(key);
    await expect(result.or(page.getByRole("dialog").getByText(new RegExp(`^Question ${i + 2} of`)).first())).toBeVisible();
    await hold(page, 1600);
    if (await result.isVisible()) break;
  }
  await caption(page, "Saved with its comparisons, in one transaction.", 3500);
  await hold(page, 3500);
  await pick(page.getByRole("link", { name: "Done" }).or(page.getByRole("button", { name: "Done" })));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 1500);

  // Details, then change of heart: back to want to try.
  await pick(page.getByRole("link", { name: `Details of ${DEMO_PLACE}` }));
  await expect(page.getByRole("dialog").getByRole("heading", { name: DEMO_PLACE })).toBeVisible();
  await caption(page, "Every place has its details: rank, visits, notes, and what to do next.", 3500);
  await hold(page, 3500);
  await pick(page.getByRole("button", { name: "Move to want to try" }));
  await caption(page, "Changed your mind? Move it back to want to try. It leaves the ranking.", 3500);
  await hold(page, 1500);
  await pick(page.getByRole("button", { name: "Move", exact: true }));
  await expect(page.getByRole("button", { name: "I've been" })).toBeVisible();
  await hold(page, 2500);
  await pick(page.getByRole("button", { name: "Delete", exact: true }));
  await hold(page, 800);
  await pick(page.getByRole("button", { name: "Delete place" }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 1500);

  // Re-rank an old favourite, think better of it.
  await caption(page, "Tastes change: re-rank any place.", 3000);
  await pick(page.getByRole("list", { name: /ranked/i }).first().getByRole("button").filter({ hasText: "Padella" }));
  await hold(page, 2000);
  await pick(page.getByRole("link", { name: /^Re-rank/ }));
  const card = page.getByRole("dialog");
  await expect(card.getByText(/^Question 1 of/).first()).toBeVisible();
  await hold(page, 1500);
  await pick(card.getByRole("button", { name: /^Padella was better/ }));
  await hold(page, 1200);
  await caption(page, "Undo, or keep it where it was.", 3000);
  await pick(card.getByRole("button", { name: "Undo" }));
  await hold(page, 1000);
  await pick(page.getByRole("link", { name: /^Keep at #2/ }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 2500);
}
