import { expect, type Page } from "@playwright/test";
import { caption, chapter, hold, pick, type } from "./director";

/**
 * Guest mode, from the explorer already on screen: list and map in sync,
 * ranking by comparison, add / search / delete, the cuisine row and Filters.
 */
export async function guestStory(page: Page) {
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();

  // The list and the map stay in step both ways.
  const ranked = page.getByRole("list", { name: /ranked/i }).first();
  await caption(page, "Hover a row and its pin lights up on the map.", 3500);
  for (const name of ["Brat", "Padella", "Kiln"]) {
    await ranked.getByRole("button").filter({ hasText: name }).hover();
    await hold(page, 1100);
  }
  await caption(page, "Choose one and the map flies to it.", 3000);
  await pick(ranked.getByRole("button").filter({ hasText: "St. JOHN" }));
  await hold(page, 3200);
  await pick(page.locator(".leaflet-popup-close-button"));
  await hold(page, 800);

  // Ranking by comparison.
  await chapter(page, "Ranked by comparison", "Been somewhere new? Answer a few “which was better?” questions instead of giving stars.", 3500);
  await caption(page, "Ikoyi is on the want-to-try list (the honey pins).", 3000);
  await pick(page.getByRole("tab", { name: /^Want to try/ }));
  await hold(page, 1200);
  await pick(page.getByRole("list", { name: /want/i }).first().getByRole("button").filter({ hasText: "Ikoyi" }));
  await hold(page, 2500);
  await caption(page, "Mark it as been, and the questions start right away.", 3000);
  await pick(page.getByRole("button", { name: "I've been" }));
  const card = page.getByRole("dialog");
  await expect(card.getByText(/^Question 1 of/).first()).toBeVisible();
  await hold(page, 1800);
  await caption(page, "Ranks are hidden while you choose, so they can't sway you.", 3500);
  await hold(page, 1500);

  await pick(card.getByRole("button", { name: /^Ikoyi was better/ }));
  await hold(page, 1500);
  await pick(card.getByRole("button", { name: /^Ikoyi was better/ }));
  await hold(page, 1500);
  await caption(page, "Changed your mind? Undo.", 2500);
  await pick(card.getByRole("button", { name: "Undo" }));
  await hold(page, 1500);
  await pick(card.getByRole("button", { name: /^Ikoyi was better/ }));
  await hold(page, 1500);
  await caption(page, "Can't split them? “Too close to call” places it right below.", 3500);
  await hold(page, 1200);
  await pick(card.getByRole("button", { name: /^Too close to call/ }));
  await expect(page.getByRole("heading", { name: "Ikoyi is your #3" })).toBeVisible();
  await hold(page, 4000);
  await pick(page.getByRole("link", { name: "Done" }).or(page.getByRole("button", { name: "Done" })));
  await expect(page).toHaveURL(/\/guest(\?|$)/);
  await pick(page.getByRole("tab", { name: /^Ranked/ }));
  await caption(page, "Ikoyi now sits at #3, and everything below moved down one.", 3500);
  await hold(page, 3500);

  // Adding, finding and removing.
  await chapter(page, "Your places, your way", "Add a place, find it again, filter the list and the map together.", 3200);
  await pick(page.getByRole("link", { name: "Add a place" }));
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByLabel("Name")).toBeVisible();
  await hold(page, 1000);
  await type(sheet.getByLabel("Name"), "Bao Bar");
  await type(sheet.getByLabel("Cuisine", { exact: true }), "Taiwanese");
  await type(sheet.getByLabel("Known for"), "Fried chicken bao");
  await hold(page, 800);
  await pick(sheet.getByRole("button", { name: "Save place" }));
  await expect(page).toHaveURL(/\/guest(\?|$)/);
  await hold(page, 1500);

  const search = page.getByPlaceholder("Search your places");
  await caption(page, "Search narrows the list and the map at once, with a live count.", 3500);
  await type(search, "Bao Bar");
  await hold(page, 1500);
  // Not ranked yet, so the match is shown from Want to try, right here.
  await expect(page.getByRole("heading", { name: "1 match in Want to try" })).toBeVisible();
  await caption(page, "It's on the want-to-try list, so the match shows up right here.", 3500);
  await hold(page, 3000);
  await pick(page.getByRole("link", { name: "Details of Bao Bar" }));
  await hold(page, 2500);
  await caption(page, "Deleting asks first.", 2500);
  await pick(page.getByRole("button", { name: "Delete", exact: true }));
  await hold(page, 1200);
  await pick(page.getByRole("button", { name: "Delete place" }));
  await expect(page).toHaveURL(/\/guest(\?|$)/);
  await hold(page, 1200);
  await pick(page.getByRole("button", { name: "Clear search and filters" }).or(page.getByRole("button", { name: "Clear all" })).first());
  await hold(page, 1500);

  const cuisineRow = page.getByRole("radiogroup", { name: "Cuisine" });
  await caption(page, "One tap on a cuisine, and the list and the map show just those.", 3500);
  await pick(cuisineRow.getByRole("radio", { name: "Thai" }));
  await hold(page, 3000);
  await pick(cuisineRow.getByRole("radio", { name: "All" }));
  await hold(page, 1200);

  await caption(page, "The rest live under Filters: here, only the ££ places.", 3500);
  await pick(page.getByRole("button", { name: "Filters" }));
  await hold(page, 1000);
  await pick(page.getByRole("group", { name: "Price" }).getByRole("button").nth(1));
  await hold(page, 3500);
  await pick(page.getByRole("button", { name: "Clear all" }));
  await hold(page, 1000);
  await pick(page.getByRole("button", { name: "Filters" }));
  await hold(page, 1500);
}
