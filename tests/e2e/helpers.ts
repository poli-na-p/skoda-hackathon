import type { Page } from "@playwright/test";

export const PILOT = { user: process.env.APP_PILOT_USER ?? "pilot", pass: process.env.APP_PILOT_PASSWORD ?? "changeme" };
export const HR = { user: process.env.APP_ADMIN_USER ?? "admin", pass: process.env.APP_ADMIN_PASSWORD ?? "changeme" };

export async function login(page: Page, who: { user: string; pass: string }) {
  await page.goto("/login");
  await page.locator("#username").fill(who.user);
  await page.locator("#password").fill(who.pass);
  await page.locator("form button[type=submit], form button").last().click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}
