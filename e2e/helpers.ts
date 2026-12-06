import { expect, type Page } from "@playwright/test";

/**
 * Answer one "Which was better?" question and wait for the card to move on.
 * The card ignores a second answer that lands too soon (its double-tap
 * guard, 200ms), so each answer pauses like a person would, then waits for
 * the next question or the result.
 */
export async function answer(page: Page, choice: "subject" | "opponent" | "tie", nextQuestion?: number) {
  await humanPause(page);
  const card = page.getByRole("dialog");
  if (choice === "tie") {
    await card.getByRole("button", { name: /^Too close to call/ }).click();
  } else {
    // The subject is always the first of the two choices.
    await card.getByRole("button", { name: /was better/ }).nth(choice === "subject" ? 0 : 1).click();
  }
  if (nextQuestion) await expectQuestion(page, nextQuestion);
}

/** Longer than the ranking card's double-tap guard. */
export function humanPause(page: Page) {
  return page.waitForTimeout(250);
}

export async function expectQuestion(page: Page, n: number) {
  await expect(page.getByRole("dialog").getByText(new RegExp(`^Question ${n} of`)).first()).toBeVisible();
}

/** The rail's live count, e.g. "Showing 8 of 32 places". */
export function resultCount(page: Page) {
  return page.getByRole("status").filter({ hasText: /^Showing/ });
}

/** Wait until the client has taken over (the map has mounted its markers). */
export async function waitForMap(page: Page) {
  await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
}
