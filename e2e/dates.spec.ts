// A date must show the day that was entered, wherever the browser is. Read the usual
// way, 2031-03-01 is midnight in UTC, which west of it is still the day before.
import { expect, test } from "./app";
import { dialog, table } from "./ui";

test.use({ timezoneId: "America/Los_Angeles" });

test("with the browser west of UTC, dates show as entered", async ({ page }) => {
  const form = dialog(page);
  await page.goto("/deals");
  const deals = table(page, "deals");
  await deals.edit("Route planning");
  await form.fill({ "Close date": "2031-03-01" });
  await form.press("Save");
  await expect(deals.row("Route planning")).toContainText("1 Mar 2031");

  await deals.row("Route planning").getByRole("link", { name: "Route planning" }).click();
  await expect(page.locator(".details")).toContainText("1 Mar 2031");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(form.field("Close date")).toHaveValue("2031-03-01");
  await form.press("Cancel");

  await page.getByRole("button", { name: "Log activity" }).click();
  await form.fill({
    Description: "Review the contract",
    When: "2031-03-01T00:30",
    "Follow-up date (optional)": "2031-03-01",
  });
  await form.press("Save");
  const entry = page.locator(".event").filter({ hasText: "Review the contract" });
  await expect(entry).toContainText("1 Mar 2031, 00:30");
  await expect(entry).toContainText("Due 1 Mar 2031");

  await page.getByRole("navigation").getByRole("link", { name: "Pipeline" }).click();
  await expect(page.locator(".deal").filter({ hasText: "Route planning" })).toContainText(
    "1 Mar 2031",
  );
});
