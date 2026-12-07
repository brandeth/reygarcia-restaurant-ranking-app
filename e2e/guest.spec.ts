import { expect, test } from "@playwright/test";
import { answer, expectQuestion, resultCount, waitForMap } from "./helpers";

// Each test gets a fresh browser context, so guest mode starts from the
// London sample every time (32 places, 14 ranked).

test.describe("guest mode", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/guest");
    await waitForMap(page);
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
  });

  test("I've been → rank with undo and a tie, kept after reload", async ({ page }) => {
    // Pin → popup → "I've been" opens the questions straight away.
    await page.getByRole("button", { name: /^Ikoyi, want to try/ }).click();
    await page.getByRole("button", { name: "I've been" }).click();
    await expect(page).toHaveURL(/\/guest\/places\/ikoyi\/rank$/);
    await expectQuestion(page, 1);

    await answer(page, "subject", 2);
    await answer(page, "subject", 3);

    // Undo steps back one question.
    await page.getByRole("dialog").getByRole("button", { name: "Undo" }).click();
    await expectQuestion(page, 2);
    await answer(page, "subject", 3);

    // Against Padella (#2): too close to call puts Ikoyi directly below it.
    await expect(page.getByRole("button", { name: /^Padella was better/ })).toBeVisible();
    await answer(page, "tie");
    await expect(page.getByRole("heading", { name: "Ikoyi is your #3" })).toBeVisible();
    await expect(page.getByText("Placed at #3 of 15.")).toBeVisible();

    await page.getByRole("link", { name: "Done" }).or(page.getByRole("button", { name: "Done" })).click();
    await expect(page).toHaveURL(/\/guest(\?|$)/);
    const ranked = page.getByRole("list", { name: /ranked/i }).first();
    await expect(ranked.getByRole("listitem").nth(2)).toContainText("Ikoyi");

    // Kept in this tab's sessionStorage.
    await page.reload();
    await waitForMap(page);
    await expect(page.getByRole("tab", { name: /Ranked\s*15/ })).toBeVisible();
    await expect(page.getByRole("list", { name: /ranked/i }).first().getByRole("listitem").nth(2)).toContainText("Ikoyi");
  });

  test("add, search for, and delete a place", async ({ page }) => {
    await page.getByRole("link", { name: "Add a place" }).click();
    const sheet = page.getByRole("dialog");
    await sheet.getByLabel("Name").fill("E2E Canteen");

    // Status cards and the £ scale: native radios underneath, so roles work.
    await expect(sheet.getByRole("radio", { name: /Want to try/ })).toBeChecked();
    const price = sheet.getByRole("radiogroup", { name: "Price" });
    await expect(sheet.getByText("Not sure")).toBeVisible();
    await price.getByText("Pricey").click();
    await expect(price.getByRole("radio", { name: /Pricey/ })).toBeChecked();
    await sheet.getByRole("button", { name: /^Clear/ }).click();
    await expect(price.getByRole("radio", { name: /Pricey/ })).not.toBeChecked();
    await expect(price.getByRole("radio", { name: /Cheap eats/ })).toBeFocused();
    await page.keyboard.press("ArrowRight"); // Arrows choose, as in any radio group.
    await expect(price.getByRole("radio", { name: /Mid/ })).toBeChecked();

    await sheet.getByRole("button", { name: "Save place" }).click();
    await expect(page).toHaveURL(/\/guest(\?|$)/);
    await expect(resultCount(page)).toHaveText("Showing all 33 places");

    // No location, so no pin: search finds it in the other tab and shows it here.
    await page.getByPlaceholder("Search your places").fill("E2E Can");
    await expect(resultCount(page)).toHaveText("Showing 1 of 33 places");
    await expect(page.getByRole("heading", { name: "1 match in Want to try" })).toBeVisible();
    await expect(page.getByRole("list", { name: "1 match in Want to try" })).toContainText("Price: Mid");
    await page.getByRole("list", { name: "1 match in Want to try" }).getByRole("link", { name: "Details of E2E Canteen" }).click();

    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await page.getByRole("button", { name: "Delete place" }).click();
    await expect(page).toHaveURL(/\/guest(\?|$)/);
    await expect(resultCount(page)).toHaveText("Showing 0 of 32 places");
  });

  test("matches in the other tab show in this one, and choosing one goes there", async ({ page }) => {
    const ranked = page.getByRole("tab", { name: /^Ranked/ });
    const want = page.getByRole("tab", { name: /^Want to try/ });
    const search = page.getByPlaceholder("Search your places");

    // From Want to try, a ranked place: its row shows here, with its real rank.
    await want.click();
    await search.fill("Padella");
    const matches = page.getByRole("list", { name: "1 match in Ranked" });
    await expect(matches.getByRole("listitem")).toHaveCount(1);
    await expect(matches).toContainText("Padella");
    await expect(matches).toContainText("2");
    await expect(want).toHaveAttribute("aria-selected", "true"); // Typing never switches tabs.

    // Choosing it opens it in its own tab and on the map.
    await matches.getByRole("button", { name: /Padella/ }).first().click();
    await expect(ranked).toHaveAttribute("aria-selected", "true");
    await expect(page.locator(".leaflet-popup")).toContainText("Padella");

    // Many matches: the first five, then a way to see them all.
    await search.fill("na");
    await expect(resultCount(page)).toHaveText("Showing 8 of 32 places");
    const preview = page.getByRole("list", { name: "8 matches in Want to try" });
    await expect(preview.getByRole("listitem")).toHaveCount(5);
    await page.getByRole("button", { name: "See all 8 in Want to try" }).click();
    await expect(want).toHaveAttribute("aria-selected", "true");
    await expect(want).toBeFocused();
    await expect(page.getByRole("tabpanel").getByRole("listitem")).toHaveCount(8);

    // Nothing anywhere: say so, and offer the way out.
    await search.fill("zzzz");
    await expect(page.getByText("No places match your search and filters.")).toBeVisible();
    await page.getByRole("button", { name: "Clear search and filters" }).click();
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
  });

  test("a new place the filters hide gets a notice with a way to show it", async ({ page }) => {
    const search = page.getByPlaceholder("Search your places");
    const notice = page.getByText(/is saved, but your search and filters hide it/);

    async function addHidden(name: string) {
      await page.getByRole("link", { name: "Add a place" }).click();
      const sheet = page.getByRole("dialog");
      await sheet.getByLabel("Name").fill(name);
      await sheet.getByRole("button", { name: "Save place" }).click();
      await expect(page).toHaveURL(/\/guest(\?|$)/);
    }

    // Searching Soho, then saving a place that isn't in Soho.
    await search.fill("Soho");
    await addHidden("E2E Hideaway");
    await expect(notice).toContainText("E2E Hideaway");
    await expect(search).toHaveValue("Soho"); // The filters stay until asked.

    // Show it: filters cleared, its tab, its row selected and focused.
    await page.getByRole("button", { name: "Show it" }).click();
    await expect(notice).toHaveCount(0);
    await expect(search).toHaveValue("");
    await expect(resultCount(page)).toHaveText("Showing all 33 places");
    await expect(page.getByRole("tab", { name: /^Want to try/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("link", { name: "Add a location" })).toBeFocused();

    // Dismissed, it goes and focus returns to the search.
    await search.fill("Soho");
    await addHidden("E2E Hideaway Two");
    await expect(notice).toContainText("E2E Hideaway Two");
    await page.getByRole("button", { name: "Dismiss" }).click();
    await expect(notice).toHaveCount(0);
    await expect(search).toBeFocused();

    // A place the filters don't hide needs no notice.
    await search.fill("E2E");
    await addHidden("E2E Visible");
    await expect(resultCount(page)).toHaveText("Showing 3 of 35 places");
    await expect(notice).toHaveCount(0);
  });

  test("filters and the tab live in the URL: links, reloads and sheets keep them", async ({ page }) => {
    const search = page.getByPlaceholder("Search your places");
    const want = page.getByRole("tab", { name: /^Want to try/ });

    // A shared link opens filtered.
    await page.goto("/guest?q=soho&price=2,3&tab=want");
    await waitForMap(page);
    await expect(search).toHaveValue("soho");
    await expect(want).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: /^Filters/ })).toContainText("2");
    await expect(resultCount(page)).toHaveText("Showing 8 of 32 places");

    // Changes replace the URL; a reload keeps them.
    await search.fill("soho bao");
    await expect(page).toHaveURL(/\/guest\?q=soho\+bao&price=2,3&tab=want$/);
    await page.reload();
    await waitForMap(page);
    await expect(search).toHaveValue("soho bao");
    await expect(resultCount(page)).toHaveText("Showing 1 of 32 places");

    // A sheet has its own URL; closing it brings the query back.
    await page.getByRole("tab", { name: /^Ranked/ }).click();
    await expect(page).toHaveURL(/\/guest\?q=soho\+bao&price=2,3$/);
    await page.getByRole("link", { name: "Add a place" }).click();
    await expect(page).toHaveURL(/\/guest\/places\/new$/);
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/guest\?q=soho\+bao&price=2,3$/);
    await expect(resultCount(page)).toHaveText("Showing 1 of 32 places");

    // Clearing everything leaves the bare path.
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/guest$/);
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
  });

  test("filters drive the list and the map together", async ({ page }) => {
    await page.getByPlaceholder("Search your places").fill("Soho");
    await expect(resultCount(page)).toHaveText(/^Showing \d+ of 32 places$/);
    const text = (await resultCount(page).textContent()) ?? "";
    const shown = Number(text.match(/Showing (\d+)/)?.[1]);
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(32);

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(resultCount(page)).toHaveText("Showing all 32 places");
  });

  test("the cuisine row picks one cuisine at a time, by mouse or keyboard", async ({ page }) => {
    const row = page.getByRole("radiogroup", { name: "Cuisine" });
    await expect(row.getByRole("radio", { name: "All" })).toBeChecked();
    // Commonest first: two Taiwanese and two Thai lead the ranked tab.
    await expect(row.getByRole("radio").nth(1)).toHaveText("Taiwanese");

    // No scrollbar: arrows at the ends, each only while there's more that way.
    // (aria-hidden pointer helpers, so found by CSS rather than by role.)
    const arrows = page.locator('[role="radiogroup"][aria-label="Cuisine"] ~ div > button');
    await expect(arrows).toHaveCount(1); // At the start: only "more to the right".
    await arrows.first().click();
    await expect(arrows).toHaveCount(2);
    await expect.poll(() => row.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
    await row.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    await expect(arrows).toHaveCount(1); // At the end: only "back to the left".
    await row.evaluate((el) => el.scrollTo({ left: 0 }));
    await expect(arrows).toHaveCount(1);

    await row.getByRole("radio", { name: "Thai" }).click();
    await expect(resultCount(page)).toHaveText("Showing 3 of 32 places");
    const ranked = page.getByRole("list", { name: /ranked/i }).first();
    await expect(ranked.getByRole("listitem")).toHaveCount(2);
    // Ranks stay the real ones.
    await expect(ranked.getByRole("listitem").first()).toContainText("Kiln");
    await expect(ranked.getByRole("listitem").first()).toContainText("3");

    // One Tab stop; arrows move along and choose.
    await expect(row.getByRole("radio", { name: "Thai" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(row.getByRole("radio", { name: "Basque" })).toBeChecked();
    await expect(row.getByRole("radio", { name: "Thai" })).not.toBeChecked();
    await page.keyboard.press("Home");
    await expect(row.getByRole("radio", { name: "All" })).toBeChecked();
    await expect(resultCount(page)).toHaveText("Showing all 32 places");

    // Cuisine lives in the row now, not in the Filters panel.
    await page.getByRole("button", { name: "Filters" }).click();
    await expect(page.getByRole("group", { name: "Price" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Cuisine" })).toHaveCount(0);
  });
});
