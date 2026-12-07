import { expect, test } from "@playwright/test";
import { answer, expectQuestion, humanPause, resultCount, waitForMap } from "./helpers";
import { deleteTestPlaces, localSupabaseUp, TEST_EMAIL as EMAIL, TEST_PASSWORD as PASSWORD } from "./local-supabase";

// Runs against LOCAL Supabase only, as the seeded test account (see
// .env.example). Skipped when local Supabase isn't running.
const PREFIX = "E2E ";
const removeTestPlaces = () => deleteTestPlaces(`${PREFIX}%`);

test.describe("signed in (local Supabase)", () => {
  test.beforeAll(async () => {
    test.skip(!(await localSupabaseUp()), "local Supabase isn't running (npx supabase start)");
    await removeTestPlaces();
  });
  test.afterAll(async () => {
    await removeTestPlaces();
  });

  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByRole("textbox", { name: "Password", exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/map(\?|$)/);
    await waitForMap(page);
  });

  test("a new place the filters hide gets a notice", async ({ page }) => {
    const search = page.getByPlaceholder("Search your places");
    await search.fill("Soho");
    await page.getByRole("link", { name: "Add a place" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Name").fill(`${PREFIX}Hideaway`);
    await sheet.getByRole("button", { name: "Save place" }).click();
    // Saving redirects to the bare /map; the search comes back into the URL.
    await expect(page).toHaveURL(/\/map\?q=Soho$/);

    await expect(page.getByText(`${PREFIX}Hideaway is saved, but your search and filters hide it.`)).toBeVisible();
    await page.getByRole("button", { name: "Show it" }).click();
    await expect(resultCount(page)).toHaveText("Showing all 33 places");
    await expect(page.getByRole("tab", { name: /^Want to try/ })).toHaveAttribute("aria-selected", "true");
    await expect(page).toHaveURL(/\/map\?tab=want$/);
    await removeTestPlaces();
  });

  test("add a been place, rank it by keyboard, then delete it", async ({ page }) => {
    const name = `${PREFIX}Diner`;
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
    const ranked = (await page.getByRole("tab", { name: /^Ranked/ }).textContent())?.match(/\d+/)?.[0];
    const before = Number(ranked);

    await page.getByRole("link", { name: "Add a place" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Name").fill(name);
    await sheet.getByText("Been here").click();
    await sheet.getByRole("button", { name: "Save place" }).click();

    // Saving a been place opens the questions; answer them all by keyboard.
    await expect(page).toHaveURL(/\/map\/places\/[\w-]+\/rank$/);
    await expectQuestion(page, 1);
    for (let q = 2; ; q++) {
      await humanPause(page);
      await page.keyboard.press("ArrowRight");
      const done = page.getByRole("heading", { name: `${name} is your #${before + 1}` });
      const next = page.getByRole("dialog").getByText(new RegExp(`^Question ${q} of`)).first();
      await expect(done.or(next)).toBeVisible();
      if (await done.isVisible()) break;
    }
    await expect(page.getByText(`Placed at #${before + 1} of ${before + 1}.`)).toBeVisible();

    // The details sheet reads it back from the database.
    const id = page.url().match(/places\/([\w-]+)\/rank/)?.[1];
    await page.goto(`/map/places/${id}`);
    await expect(page.getByRole("dialog").getByText(`#${before + 1}`).first()).toBeVisible();

    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: "Delete place" }).click();
    await expect(page).toHaveURL(/\/map(\?|$)/);
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
    await expect(page.getByRole("tab", { name: new RegExp(`^Ranked\\s*${before}`) })).toBeVisible();
  });

  test("re-rank a place, undo, and keep its rank", async ({ page }) => {
    // Row → flies to the pin and opens its popup.
    await page.getByRole("list", { name: /ranked/i }).first().getByRole("button").filter({ hasText: "Padella" }).click();
    await page.getByRole("link", { name: /^Re-rank/ }).click();
    await expectQuestion(page, 1);
    await answer(page, "subject", 2);
    await page.getByRole("dialog").getByRole("button", { name: "Undo" }).click();
    await expectQuestion(page, 1);

    // Nothing answered: the way out keeps the current rank.
    await page.getByRole("link", { name: /^Keep at #2/ }).click();
    await expect(page).toHaveURL(/\/map(\?|$)/);
    await expect(page.getByRole("list", { name: /ranked/i }).first().getByRole("listitem").nth(1)).toContainText("Padella");
  });

  test("sign out returns to the public site", async ({ page }) => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).not.toHaveURL(/\/map/);
    await page.goto("/map");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
