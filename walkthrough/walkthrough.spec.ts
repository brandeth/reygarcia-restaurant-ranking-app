import { expect, test, type Page } from "@playwright/test";
import { deleteTestPlaces, localSupabaseUp, TEST_EMAIL, TEST_PASSWORD } from "../e2e/local-supabase";
import { caption, chapter, hold, pick, smoothScrollTo, startRecording, stopRecording, type } from "./director";
import { guestStory } from "./stories";

/**
 * One continuous, narrated video of Tastemap for showcasing: the landing page,
 * guest mode and (when local Supabase is running) the signed-in map.
 * `npm run demo:video` → videos/tastemap-walkthrough.webm
 *
 * Not a test suite (that's e2e/): it only fails if a step can't be done.
 * WALKTHROUGH_PACE scales every pause (1 = showcase pace, 0.5 = quicker).
 */

const OUTPUT = "videos/tastemap-walkthrough.webm";
// The one place the signed-in part adds (and removes) on the test account.
const DEMO_PLACE = "The Corner Kitchen";

test.setTimeout(15 * 60_000);

test("Tastemap walkthrough", async ({ page }) => {
  const supabase = await localSupabaseUp();
  if (supabase) await deleteTestPlaces(DEMO_PLACE);

  await startRecording(page, OUTPUT);

  try {
    await test.step("landing", () => landing(page));
    await test.step("guest", async () => {
      await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
      await chapter(page, "One map, one honest list", "Guest mode: 32 real London places, 14 already ranked. Nothing leaves this tab.", 3200);
      await guestStory(page);
    });
    if (supabase) await test.step("signedIn", () => signedIn(page));
    else {
      await caption(page, "Signed-in part skipped: local Supabase isn't running.", 3000);
      await hold(page, 3000);
    }
    await chapter(page, "Tastemap.", "Your definitive map of where to eat. Try it as a guest, no account needed.", 4500);
  } finally {
    await stopRecording(page);
    if (supabase) await deleteTestPlaces(DEMO_PLACE);
  }
});

// ─── Story ────────────────────────────────────────────────────────────────

async function landing(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await chapter(page, "Tastemap", "A personal map and an honestly ranked list of every place you've eaten.", 3200);
  await caption(page, "Star ratings blur together. Here a place earns its rank head to head.", 4000);
  await hold(page, 3500);

  // Down through the app picture and the feature cards to the working demo.
  // The "Try the ranking" section: the question card, then the result in its place.
  const demo = page.locator("#try");
  await smoothScrollTo(page, demo, 140);
  await caption(page, "The landing page has a working demo: pick the better of two.", 3500);
  await hold(page, 2500);
  const demoResult = demo.getByRole("heading", { name: /is your #\d+/ });
  // Answer until it's placed, waiting each time for the next question or the
  // result (picking again during the change would wait on a vanished button).
  for (const [i, side] of [0, 1, 0, 1].entries()) {
    await pick(demo.getByRole("button", { name: /was better/ }).nth(side));
    await expect(demoResult.or(demo.getByText(new RegExp(`^Question ${i + 2} of`, "i")).first())).toBeVisible();
    await hold(page, 1300);
    if (await demoResult.isVisible()) break;
  }
  await expect(demoResult).toBeVisible();
  await caption(page, "A few questions, and it knows exactly where the place belongs.", 3500);
  await hold(page, 3500);

  await smoothScrollTo(page, page.locator("body"), 0, "up");
  await hold(page, 800);
  await pick(page.getByRole("link", { name: /try as guest/i }).first());
  await expect(page).toHaveURL(/\/guest(\?|$)/);
}

async function signedIn(page: Page) {
  await chapter(page, "Your own map", "Sign in and it's saved to your account, private to you.", 3200);
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await hold(page, 1500);
  await type(page.getByLabel("Email"), TEST_EMAIL);
  await type(page.getByRole("textbox", { name: "Password", exact: true }), TEST_PASSWORD);
  await pick(page.getByRole("button", { name: "Sign in", exact: true }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
  await hold(page, 2000);

  await caption(page, "A place you've been goes straight into the questions.", 3500);
  await pick(page.getByRole("link", { name: "Add a place" }));
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByLabel("Name")).toBeVisible();
  await type(sheet.getByLabel("Name"), DEMO_PLACE);
  await type(sheet.getByLabel("Cuisine", { exact: true }), "British");
  await type(sheet.getByLabel("Known for"), "Sunday roast");
  await pick(sheet.getByText("Been here"));
  await hold(page, 800);
  await pick(sheet.getByRole("button", { name: "Save place" }));
  await expect(page).toHaveURL(/\/rank$/);
  await hold(page, 2000);

  await caption(page, "All by keyboard: ← and → choose, 0 is too close to call.", 4000);
  await hold(page, 2500);
  const result = page.getByRole("heading", { name: new RegExp(`^${DEMO_PLACE} is your #\\d+`) });
  for (const [i, key] of ["ArrowRight", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"].entries()) {
    await page.keyboard.press(key);
    await expect(result.or(page.getByRole("dialog").getByText(new RegExp(`^Question ${i + 2} of`)).first())).toBeVisible();
    await hold(page, 1600);
    if (await result.isVisible()) break;
  }
  await expect(result).toBeVisible();
  await caption(page, "Saved with its comparisons, in one transaction.", 3500);
  await hold(page, 3500);
  await pick(page.getByRole("link", { name: "Done" }).or(page.getByRole("button", { name: "Done" })));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 1500);

  await pick(page.getByRole("link", { name: `Details of ${DEMO_PLACE}` }));
  await hold(page, 3000);
  await pick(page.getByRole("button", { name: "Delete", exact: true }));
  await hold(page, 1000);
  await pick(page.getByRole("button", { name: "Delete place" }));
  await expect(page).toHaveURL(/\/map(\?|$)/);
  await hold(page, 1500);
  await pick(page.getByRole("button", { name: "Sign out" }));
  await hold(page, 2500);
}
