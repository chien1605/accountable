// A picture of every screen at both widths, in test-results/screens, to check by eye
// against the mockup and the brand.
import type { Page } from "@playwright/test";
import { expect, test } from "./app";

async function open(page: Page, path: string, link?: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  if (link) {
    await page.getByRole("main").getByRole("link", { name: link, exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(link);
    await page.waitForLoadState("networkidle");
  }
}

const SCREENS: [name: string, path: string, link?: string][] = [
  ["dashboard", "/"],
  ["organizations", "/organizations"],
  ["organization", "/organizations", "Harbor Freight Lines"],
  ["contacts", "/contacts"],
  ["contact", "/contacts", "Priya Nair"],
  ["deals", "/deals"],
  ["deal", "/deals", "Route planning"],
  ["pipeline", "/pipeline"],
];

for (const [width, height] of [
  // 1280 less the width of a scrollbar, which a real window has and these pictures lack.
  [1263, 800],
  [1280, 800],
  [1440, 900],
]) {
  test(`every screen at ${width} wide`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    // So that charts are not caught half drawn.
    await page.emulateMedia({ reducedMotion: "reduce" });
    const shot = (name: string) =>
      page.screenshot({ path: `test-results/screens/${width}-${name}.png`, fullPage: true });

    for (const [name, path, link] of SCREENS) {
      await open(page, path, link);
      await shot(name);
    }

    await open(page, "/pipeline");
    await page.getByRole("button", { name: "Add deal to Proposal" }).click();
    await shot("deal-form");
    await open(page, "/contacts", "Priya Nair");
    await page.getByRole("button", { name: "Log activity" }).click();
    await shot("activity-form");
  });
}
