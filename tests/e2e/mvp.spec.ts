import { expect, test } from "@playwright/test";
import { HR, login, PILOT } from "./helpers";

test("pilot sees the garage with the car, Continue button and stats", async ({ page }) => {
  await login(page, PILOT);
  await expect(page.getByRole("link", { name: /Continue/ })).toBeVisible();
  await expect(page.getByText("Route map").first()).toBeVisible();
  await expect(page.getByText(/active days/)).toBeVisible();
});

test("every nav link opens a page (no 404)", async ({ page }) => {
  await login(page, PILOT);
  for (const path of ["/pit/missions", "/pit/profile", "/pit/garage", "/pit/stk", "/pit/skopilot"]) {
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
