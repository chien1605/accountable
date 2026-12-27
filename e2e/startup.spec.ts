import { expect, test } from "./app";
import { dialog, table } from "./ui";

test("opens on the dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("keeps working when the internet goes off", async ({ page }) => {
  await page.goto("/organizations");
  const organizations = table(page, "organizations");
  await expect(organizations.rows).toHaveCount(12);
  // What the browser tells the page when the network drops.
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));

  await organizations.add();
  const form = dialog(page);
  await form.fill({ Name: "Offline Co" });
  await form.press("Save");

  await expect(organizations.rows).toHaveCount(13);
});

test("all five sections show the sample data", async ({ page }) => {
  await page.goto("/");
  const open = (name: string) =>
    page.getByRole("navigation").getByRole("link", { name }).click();
  await expect(page.getByRole("region", { name: "Open pipeline", exact: true })).toContainText(
    "16 open deals",
  );

  await open("Organizations");
  await expect(table(page, "organizations").rows).toHaveCount(12);
  await open("Contacts");
  await expect(table(page, "contacts").rows).toHaveCount(30);
  await open("Deals");
  await expect(table(page, "deals").rows).toHaveCount(44);
  await open("Pipeline");
  await expect(page.locator(".cards > li")).toHaveCount(44);
});
