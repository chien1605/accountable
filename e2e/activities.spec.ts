// Success criterion 5: timelines and follow-ups.
import type { Page } from "@playwright/test";
import { expect, test } from "./app";
import { dialog } from "./ui";

/** A day near today, as a date input wants it. */
function day(fromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + fromToday);
  return date.toLocaleDateString("sv");
}

function timeline(page: Page) {
  const region = page.getByRole("region", { name: "Timeline" });
  const form = dialog(page);
  return {
    entries: region.locator("li"),
    entry: (text: string) => region.locator("li").filter({ hasText: text }),
    async log(type: string, description: string, followUp?: string) {
      await region.getByRole("button", { name: "Log activity" }).click();
      await form.field("Type").selectOption(type);
      await form.fill({ Description: description });
      if (followUp) await form.fill({ "Follow-up date (optional)": followUp });
      await form.press("Save");
    },
  };
}

test("activities and changes of stage show in the timelines, newest first", async ({ page }) => {
  await page.goto("/deals");
  await page.getByRole("link", { name: "Fleet tracking pilot" }).click();
  const events = timeline(page);
  const form = dialog(page);

  await events.log("Call", "Talked about trailers");
  await expect(events.entries.first()).toContainText("Talked about trailers");

  await page.getByRole("button", { name: "Edit", exact: true }).first().click();
  await form.field("Stage").selectOption("Qualified");
  await form.press("Save");
  await expect(events.entries.first()).toContainText("Moved from New to Qualified");
  await expect(events.entries.nth(1)).toContainText("Talked about trailers");

  await events.log("Email", "Chase the signature", day(-1));
  await expect(events.entries.first()).toContainText("Chase the signature");
  await expect(events.entry("Chase the signature")).toContainText("Overdue");

  // The contact's timeline shows the deal's entries, labelled with the deal.
  await page.locator(".details").getByRole("link", { name: "Priya Nair" }).click();
  for (const text of ["Talked about trailers", "Moved from New to Qualified", "Chase the signature"]) {
    await expect(events.entry(text).getByRole("link", { name: "Fleet tracking pilot" })).toBeVisible();
  }

  await events.log("Note", "Sent a thank you", day(3));
  await expect(events.entries.first()).toContainText("Sent a thank you");
  await expect(events.entries.first()).toContainText("Due ");

  await events.entries.first().getByRole("button", { name: "Edit Sent a thank you" }).click();
  await form.fill({ Description: "Sent a thank you card" });
  await form.press("Save");
  await expect(events.entries.first()).toContainText("Sent a thank you card");

  await page.getByRole("button", { name: "Mark done: Chase the signature" }).click();
  await expect(events.entry("Chase the signature")).toContainText("Followed up");
  await expect(events.entry("Chase the signature")).not.toContainText("Overdue");

  await page.getByRole("button", { name: "Delete Sent a thank you card" }).click();
  await expect(form.box).toContainText("Only this activity is deleted.");
  await form.press("Delete");
  await expect(events.entry("Sent a thank you card")).toHaveCount(0);

  await page.reload();
  await expect(events.entry("Chase the signature")).toContainText("Followed up");
  await expect(events.entry("Sent a thank you card")).toHaveCount(0);
});
