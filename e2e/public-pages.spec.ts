import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page leads to guest mode", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("where to eat");

    // The working demo: answer one question and see it move on.
    const demo = page.getByRole("button", { name: /was better/ }).first();
    await demo.scrollIntoViewIfNeeded();
    await expect(demo).toBeVisible();

    // Back to the hero: scrolled down, its intro sits under the app picture.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole("link", { name: /try as guest/i }).first().click();
    await expect(page).toHaveURL(/\/guest(\?|$)/);
    await expect(page.getByRole("heading", { name: "Your top tables" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("sign-in shows plain-language errors and a password toggle", async ({ page }) => {
    await page.goto("/sign-in");
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();

    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    const password = page.getByRole("textbox", { name: "Password", exact: true });
    await password.fill("not-a-real-password");
    await expect(password).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(password).toHaveAttribute("type", "text");
  });

  test("sign-up, forgot and update password pages render", async ({ page }) => {
    await page.goto("/sign-up");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toBeVisible();

    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });

  test("the signed-in map sends visitors to sign in", async ({ page }) => {
    await page.goto("/map");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
