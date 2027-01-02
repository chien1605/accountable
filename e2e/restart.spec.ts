// Success criterion 2: changes outlast the app, and the reset command undoes them.
import { expect, resetData, startApp, stopApp, test } from "./app";
import { chooseDarkMode, dialog, table } from "./ui";

test("changes survive stopping and starting the app, and reset brings the sample data back", async ({
  page,
}) => {
  await page.goto("/organizations");
  const organizations = table(page, "organizations");
  const form = dialog(page);
  await organizations.add();
  await form.fill({ Name: "Zenith Supplies" });
  await form.press("Save");
  await organizations.delete("Fern Creative");
  await form.press("Delete");
  await expect(organizations.row("Fern Creative")).toHaveCount(0);

  // Leave the page first, or it reports the connection it loses.
  await page.goto("about:blank");
  await stopApp();
  await startApp();

  await page.goto("/organizations");
  await expect(organizations.row("Zenith Supplies")).toHaveCount(1);
  await expect(organizations.row("Fern Creative")).toHaveCount(0);

  // With the app running.
  resetData();

  await page.reload();
  await expect(organizations.row("Zenith Supplies")).toHaveCount(0);
  await expect(organizations.row("Fern Creative")).toHaveCount(1);
  await expect(organizations.rows).toHaveCount(12);
});

test("the choice of dark mode survives stopping and starting the app, and reset", async ({ page }) => {
  await chooseDarkMode(page);
  const chosen = async () => {
    await expect(page.getByRole("button", { name: "Light mode" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  };

  await page.goto("about:blank");
  await stopApp();
  await startApp();
  await page.goto("/");
  await chosen();

  resetData();
  await page.reload();
  await chosen();
});
