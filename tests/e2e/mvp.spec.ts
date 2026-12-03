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
  for (const path of ["/pit/missions", "/pit/profile", "/pit/tuning", "/pit/skopilot", "/pit/races", "/pit/races/run"]) {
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

test("HR can open the upload form, also for a new version of a document", async ({ page }) => {
  await login(page, HR);
  await page.getByRole("link", { name: /Upload document|Nahrát dokument/ }).click();
  await expect(page).toHaveURL(/\/hr\/upload$/);
  await expect(page.locator("input[name=files]")).toBeVisible();
  await page.goto("/hr");
  await page.locator("tbody a").first().click();
  await page.getByRole("link", { name: /Upload a new version|Nahrát novou verzi/ }).click();
  await expect(page).toHaveURL(/\/hr\/upload\?group=/);
  await expect(page.locator("select[name=pairWith]")).not.toHaveValue("");
});

test("pilots cannot open the upload form", async ({ page }) => {
  await login(page, PILOT);
  await page.goto("/hr/upload");
  await expect(page).not.toHaveURL(/\/hr\/upload/);
});
