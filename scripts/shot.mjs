// Dev helper: screenshot pages. Usage: node scripts/shot.mjs <role> <path> [path...]
// UI_LANG=cs switches the app language for the run and switches it back after.
import { chromium, devices } from "@playwright/test";
const base = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const [role, ...paths] = process.argv.slice(2);
const creds = role === "hr" ? [process.env.APP_ADMIN_USER, process.env.APP_ADMIN_PASSWORD] : [process.env.APP_PILOT_USER, process.env.APP_PILOT_PASSWORD];
const browser = await chromium.launch();
for (const [name, opts] of [["desktop", { viewport: { width: 1280, height: 900 } }], ["mobile", devices["Pixel 7"]]]) {
  if (process.env.ONLY && process.env.ONLY !== name) continue;
  const ctx = await browser.newContext({ ...opts, baseURL: base, locale: process.env.LOCALE ?? "en-GB" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  if (role !== "none") {
    await page.goto("/login");
    await page.fill("#username", creds[0] ?? "pilot");
    await page.fill("#password", creds[1] ?? "changeme");
    await page.locator("form button").last().click();
    await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 });
  }
  const lang = process.env.UI_LANG;
  const switchTo = async (l) => {
    await page.locator(`[role=group] button`, { hasText: new RegExp(`^${l}$`, "i") }).first().click();
    await page.waitForFunction((x) => document.documentElement.lang === x, l, { timeout: 15000 });
  };
  let before = null;
  if (lang) {
    await page.goto(paths[0]);
    before = await page.evaluate(() => document.documentElement.lang);
    if (before !== lang) await switchTo(lang);
  }
  for (const p of paths) {
    await page.goto(p);
    await page.waitForTimeout(800);
    const file = `.shots/${name}${lang ? `-${lang}` : ""}${p.replace(/[/?=&]/g, "_")}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log(file);
  }
  if (lang && before && before !== lang) await switchTo(before);
  await ctx.close();
}
await browser.close();
