import { expect, test } from "@playwright/test";
import { HR, login, PILOT } from "./helpers";

test("pilot signs in and lands on the pit wall", async ({ page }) => {
  await login(page, PILOT);
  await expect(page).toHaveURL(/\/pit/);
});

test("HR signs in, lands in the content library and cannot open pilot pages", async ({ page }) => {
  await login(page, HR);
  await expect(page).toHaveURL(/\/hr/);
  await page.goto("/pit");
  await expect(page).toHaveURL(/\/hr/);
});

test("HR gets 403 from progress APIs", async ({ page }) => {
  await login(page, HR);
  for (const path of ["/api/progress", "/api/pilot/me", "/api/leaderboard"]) {
    const res = await page.request.get(path);
    expect(res.status(), path).toBe(403);
  }
});

test("language switch is saved and changes the UI", async ({ page }) => {
  await login(page, PILOT);
  await page.getByRole("button", { name: "cs", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "cs");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "cs");
  await page.getByRole("button", { name: "en", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("an admin can switch to the pilot view and back", async ({ page }) => {
  await login(page, HR);
  await expect(page).toHaveURL(/\/hr/);
  await page.getByRole("button", { name: /pilot view|pohled pilota/i }).click();
  await expect(page).toHaveURL(/\/pit$/);
  await page.goto("/hr");
  await expect(page).toHaveURL(/\/pit$/); // no HR rights in the pilot view
  await page.getByRole("button", { name: /HR admin view|pohled HR admina/i }).click();
  await expect(page).toHaveURL(/\/hr$/);
});
