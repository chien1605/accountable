// Success criterion 3: the status filter, and linked records on each record's page.
import { expect, test } from "./app";
import { table } from "./ui";

test("contacts can be filtered by status", async ({ page, request }) => {
  const all: { status: string }[] = await (await request.get("/api/contacts")).json();
  await page.goto("/contacts");
  const contacts = table(page, "contacts");
  await expect(contacts.rows).toHaveCount(all.length);

  for (const status of ["Lead", "Qualified", "Customer"]) {
    await page.getByRole("button", { name: status, exact: true }).click();
    const expected = all.filter((one) => one.status === status.toLowerCase()).length;
    await expect(contacts.rows).toHaveCount(expected);
    await expect(contacts.rows.filter({ has: page.getByText(status, { exact: true }) })).toHaveCount(
      expected,
    );
  }
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(contacts.rows).toHaveCount(all.length);
});

test("an organization's page lists its contacts and deals", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Harbor Freight Lines" }).click();

  const contacts = table(page, "Contacts").region;
  for (const name of ["Priya Nair", "Luis Ortega", "Mei Tanaka"]) {
    await expect(contacts.getByRole("link", { name })).toBeVisible();
  }
  await expect(table(page, "Contacts").rows).toHaveCount(3);
  const deals = table(page, "Deals").region;
  for (const name of ["Fleet tracking pilot", "Warehouse sensors", "Route planning", "Dock scheduling"]) {
    await expect(deals.getByRole("link", { name })).toBeVisible();
  }
  await expect(table(page, "Deals").rows).toHaveCount(5);
});

test("a contact's page shows their organization and deals, and a deal's both", async ({ page }) => {
  await page.goto("/contacts");
  await page.getByRole("link", { name: "Priya Nair" }).click();
  await expect(page.locator(".details")).toContainText("Harbor Freight Lines");
  await expect(table(page, "Deals").rows).toHaveCount(3);

  await table(page, "Deals").region.getByRole("link", { name: "Route planning" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Route planning");
  await page.locator(".details").getByRole("link", { name: "Priya Nair" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Priya Nair");
  await page.locator(".details").getByRole("link", { name: "Harbor Freight Lines" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Harbor Freight Lines");
});
