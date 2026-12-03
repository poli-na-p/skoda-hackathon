import { expect, test } from "@playwright/test";
import { login, PILOT } from "./helpers";

// Completes the first open mission. Runs once (desktop) because it changes data.
test("pilot completes a mission and sees the celebration", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "data-changing flow runs on desktop only");
  await login(page, PILOT);
  await page.goto("/pit/missions");
  const open = page.locator("a", { hasText: "Open" }).first();
  test.skip((await open.count()) === 0, "no open missions left");
  await open.click();
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Answer every question (first option) and check it.
  const fieldsets = page.locator("fieldset");
  for (let i = 0; i < (await fieldsets.count()); i++) {
    const fs = fieldsets.nth(i);
    await fs.locator("label").first().click();
    await fs.getByRole("button", { name: "Check answer" }).click();
    await expect(fs.getByText("Why:")).toBeVisible();
  }
  const reflection = page.locator("#reflection");
  if (await reflection.count()) await reflection.fill("I will try this with my team next week.");
  await page.getByRole("button", { name: "Complete mission" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText(/XP/);
  await page.getByRole("link", { name: "Back to the pit wall" }).click();
  await expect(page).toHaveURL(/\/pit$/);
});
