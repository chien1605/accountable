// Screens with nothing to show say so and offer to add. Failures say what happened.
import { expect, test } from "./app";

test("with everything deleted, each screen says so and offers to add", async ({ page }) => {
  // Deleting the organizations takes their deals with them.
  for (const resource of ["organizations", "contacts"]) {
    const records: { id: number }[] = await (await page.request.get(`/api/${resource}`)).json();
    for (const { id } of records) await page.request.delete(`/api/${resource}/${id}`);
  }

  for (const noun of ["organization", "contact", "deal"]) {
    await page.goto(`/${noun}s`);
    await expect(page.getByText(`No ${noun}s yet.`)).toBeVisible();
    await expect(page.getByRole("button", { name: `Add ${noun}` })).toBeVisible();
  }

  await page.goto("/pipeline");
  await expect(page.getByRole("button", { name: /^Add deal to / })).toHaveCount(6);
  await expect(page.locator(".cards > li")).toHaveCount(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = (name: string) => page.getByRole("region", { name, exact: true });
  await expect(card("Open pipeline")).toContainText("$0");
  await expect(card("Expected revenue")).toContainText("No open deals");
  await expect(card("Overdue follow-ups")).toContainText("Nothing overdue");
  await expect(card("Sales funnel")).toContainText("No deals yet.");
  await expect(card("Follow-ups")).toContainText("Nothing is due in the next 14 days.");
  await expect(card("Recent activity")).toContainText("Nothing has happened yet.");
  await page.screenshot({ path: "test-results/screens/empty-dashboard.png", fullPage: true });
});

test("a record or a page that is not there says so", async ({ page, problems }) => {
  await page.goto("/deals/999999");
  await expect(page.getByRole("alert")).toHaveText("Deal not found");
  // The browser logs the refused request itself.
  expect(problems.splice(0)).toEqual([expect.stringContaining("404")]);

  await page.goto("/nowhere");
  await expect(page.getByRole("main")).toContainText("There is no page at this address.");
});

test("a screen that cannot load says what to check", async ({ page, problems }) => {
  await page.route("**/api/organizations", (route) => route.abort());

  await page.goto("/organizations");

  await expect(page.getByRole("alert")).toContainText("Check that the app is still running");
  expect(problems.splice(0).length).toBeGreaterThan(0);
});
