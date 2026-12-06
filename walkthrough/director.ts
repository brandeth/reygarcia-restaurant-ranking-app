import type { Locator, Page } from "@playwright/test";

/**
 * Pacing, cursor and narration for the demo videos (walkthrough.spec.ts,
 * app-demo.spec.ts): one look for both. See AGENTS.md for the screencast
 * gotchas these work around.
 */

/** Scales every pause: 1 = showcase pace, 0.5 = quicker. */
export const PACE = Number(process.env.WALKTHROUGH_PACE ?? 1);

// Grove herb green (--color-primary, light), for the cursor ring and highlight.
const GREEN = "oklch(0.52 0.098 150)";
const GREEN_SOFT = "oklch(0.52 0.098 150 / 0.12)";

/** Start recording to `path`, with a visible cursor and highlight on each action. */
export async function startRecording(page: Page, path: string) {
  await page.screencast.start({ path, size: { width: 1280, height: 800 } });
  await page.screencast.showActions({
    cursor: "pointer",
    // Every annotated action waits this long (it's when the cursor glides over
    // and the highlight shows), so it sets the pace of each click.
    duration: 900 * PACE,
    style: {
      point: `width: 34px; height: 34px; border-radius: 50%; border: 3px solid ${GREEN}; background: ${GREEN_SOFT}`,
      highlight: `outline: 3px solid ${GREEN}; outline-offset: 2px; border-radius: 12px; background: ${GREEN_SOFT}`,
      // Playwright's own action titles read like code; captions narrate instead.
      title: "display: none",
    },
  });
}

export async function stopRecording(page: Page) {
  await clearCaption();
  await page.screencast.stop();
}

export function hold(page: Page, ms: number) {
  return page.waitForTimeout(ms * PACE);
}

/**
 * Click, with the cursor gliding over and the highlight showing first (that's
 * the showActions duration), then a short beat so the result reads. One action
 * only: each annotated action (scroll, hover, click) costs the full duration.
 */
export async function pick(target: Locator) {
  await target.click();
  await target.page().waitForTimeout(350 * PACE);
}

/** Type like a person, so viewers can follow it. */
export async function type(target: Locator, text: string) {
  await pick(target);
  await target.pressSequentially(text, { delay: 85 * PACE });
  await target.page().waitForTimeout(500 * PACE);
}

// Playwright's showOverlay / showChapter wait out their whole duration before
// returning, so a caption with a duration would freeze the action under it.
// Captions are shown without one instead, and taken down by a timer or by the
// next caption, so they run alongside the clicks.
let current: { dispose(): Promise<void> } | null = null;

/** A caption bar along the bottom, in the app's own fonts and colours, for about `ms`. */
export async function caption(page: Page, text: string, ms: number) {
  await clearCaption();
  const html = `<div style="position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:880px;padding:14px 22px;border-radius:16px;background:oklch(0.22 0.03 150 / 0.92);color:#fff;font:600 20px/1.35 Switzer, system-ui, sans-serif;text-align:center;box-shadow:0 8px 30px oklch(0.2 0.05 150 / 0.35);z-index:2147483647">${text}</div>`;
  const shown = await page.screencast.showOverlay(html);
  current = shown;
  setTimeout(() => {
    if (current === shown) void clearCaption();
  }, ms * PACE);
}

export async function clearCaption() {
  const shown = current;
  current = null;
  await shown?.dispose().catch(() => {}); // The page may have moved on.
}

/** A title card between sections (this one does hold the action, on purpose). */
export async function chapter(page: Page, title: string, description: string, ms: number) {
  await clearCaption();
  await page.screencast.showChapter(title, { description, duration: ms * PACE });
}

/**
 * Glide to a target in small steps, so the video shows a scroll, not a jump.
 * Scrolls the window directly (not the mouse wheel): the wheel lands on
 * whatever is under the cursor, which on the landing page can be a card.
 */
export async function smoothScrollTo(page: Page, target: Locator, offset: number, direction: "down" | "up" = "down") {
  for (let i = 0; i < 250; i++) {
    let step: number;
    if (direction === "up") {
      const y = await page.evaluate(() => window.scrollY);
      if (y <= 0) break;
      step = -Math.min(120, y);
    } else {
      const box = await target.boundingBox();
      if (!box || box.y <= offset + 2) break;
      step = Math.min(100, box.y - offset);
    }
    const before = await page.evaluate(() => window.scrollY);
    await page.evaluate((dy) => window.scrollBy(0, dy), step);
    await page.waitForTimeout(40);
    if ((await page.evaluate(() => window.scrollY)) === before) break; // Reached the end.
  }
  await page.waitForTimeout(500 * PACE);
}
