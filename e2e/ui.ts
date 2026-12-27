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
    delete: (name: string) =>
      region.getByRole("button", { name: `Delete ${name}`, exact: true }).click(),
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
