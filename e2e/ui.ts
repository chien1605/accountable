// Ways of finding things on the screen that several test files share.
import type { Page } from "@playwright/test";
import { expect } from "./app";

/** A table, by the plural it shows or the heading above it. */
export function table(page: Page, name: string) {
  const region = page.getByRole("region", { name, exact: true });
  const rows = region.locator("tbody tr");
  return {
    region,
    rows,
    names: rows.locator("td:first-child"),
    row: (text: string) => rows.filter({ hasText: text }),
    search: (text: string) => region.getByRole("searchbox").fill(text),
    sortBy: (heading: string) => region.getByRole("button", { name: heading, exact: true }).click(),
    add: () => region.getByRole("button", { name: /^Add / }).click(),
    edit: (name: string) => region.getByRole("button", { name: `Edit ${name}`, exact: true }).click(),
    delete: (name: string) => region.getByRole("button", { name: `Delete ${name}`, exact: true }).click(),
  };
}

export function dialog(page: Page) {
  const box = page.getByRole("dialog");
  const field = (label: string) => box.getByLabel(label, { exact: true });
  return {
    box,
    field,
    fill: async (values: Record<string, string>) => {
      for (const [label, value] of Object.entries(values)) await field(label).fill(value);
    },
    async press(button: "Save" | "Delete" | "Cancel") {
      await box.getByRole("button", { name: button, exact: true }).click();
      await expect(box).toBeHidden();
    },
  };
}

/** Every screen. A record's page is reached by the link to it on its section's screen. */
export const SCREENS: [name: string, path: string, link?: string][] = [
  ["dashboard", "/"],
  ["organizations", "/organizations"],
  ["organization", "/organizations", "Harbor Freight Lines"],
  ["contacts", "/contacts"],
  ["contact", "/contacts", "Priya Nair"],
  ["deals", "/deals"],
  ["deal", "/deals", "Route planning"],
  ["pipeline", "/pipeline"],
];

export async function openScreen(page: Page, path: string, link?: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  if (link) {
    await page.getByRole("main").getByRole("link", { name: link, exact: true }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(link);
    await page.waitForLoadState("networkidle");
  }
}

/** As a person would. The browser keeps the choice for the rest of the test. */
export async function chooseDarkMode(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Dark mode" }).click();
}
