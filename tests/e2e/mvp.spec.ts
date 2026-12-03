import { expect, test } from "@playwright/test";
import { HR, login, PILOT } from "./helpers";

test("pilot sees the pit wall with level, car and this week's missions", async ({ page }) => {
  await login(page, PILOT);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
  await expect(page.getByText(/Level \d+/).first()).toBeVisible();
  await expect(page.getByText("This week's missions")).toBeVisible();
});

test("every nav link opens a page (no 404)", async ({ page }) => {
  await login(page, PILOT);
  for (const path of ["/pit/missions", "/pit/side-quests", "/pit/garage", "/pit/races", "/pit/leaderboard", "/pit/reminders", "/pit/profile"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
  }
});

test("HR library lists documents and previews missions with source quotes", async ({ page }) => {
  await login(page, HR);
  await expect(page.getByRole("heading", { name: "Content library" })).toBeVisible();
  await page.locator("table a").first().click();
  await expect(page.getByRole("heading", { name: "Generated missions" })).toBeVisible();
  await expect(page.locator("blockquote").first()).toBeVisible();
});
