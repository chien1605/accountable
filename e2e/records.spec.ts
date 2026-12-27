// Success criterion 2: add, search, sort, edit and delete, from the tables.
import { expect, test } from "./app";
import { dialog, table } from "./ui";

test("organizations: add, search, sort, edit and delete", async ({ page, request }) => {
  await page.goto("/organizations");
  const organizations = table(page, "organizations");
  const form = dialog(page);
  await expect(organizations.rows).toHaveCount(12);

  await organizations.add();
  await form.fill({ Name: "Zenith Supplies", Industry: "Wholesale", Website: "zenith.example" });
  await form.press("Save");
  await expect(organizations.rows).toHaveCount(13);

  await organizations.search("whole");
  await expect(organizations.names).toHaveText([/Zenith Supplies$/]);
  await organizations.search("no such thing");
  await expect(organizations.region).toContainText("No organizations match.");
  await organizations.search("");

  await organizations.sortBy("Name");
  await expect(organizations.names.first()).toContainText("Brightway Trust");
  await organizations.sortBy("Name");
  await expect(organizations.names.first()).toContainText("Zenith Supplies");
  // By number, not by the text of the number: only the new one has no contacts.
  await organizations.sortBy("Contacts");
  await expect(organizations.names.first()).toContainText("Zenith Supplies");

  await organizations.edit("Zenith Supplies");
  await form.fill({ Name: "Zenith Group" });
  await form.press("Save");
  await page.reload();
  await expect(organizations.row("Zenith Group")).toContainText("Wholesale");

  const linked = await (await request.get("/api/organizations/1")).json();
  await organizations.delete(linked.name);
  await expect(form.box).toContainText(`This also deletes ${linked.deals.length} deals and`);
  await expect(form.box).toContainText(`${linked.contacts.length} contacts stay, with no organization.`);
  await form.press("Delete");
  await expect(organizations.row(linked.name)).toHaveCount(0);

  const deals = await (await request.get(`/api/organizations/1`)).json();
  expect(deals.detail).toBe("Organization not found");

  await page.reload();
  await expect(organizations.rows).toHaveCount(12);
});

test("a form says why it was refused, and keeps what was typed", async ({ page, problems }) => {
  await page.goto("/organizations");
  await table(page, "organizations").add();
  const form = dialog(page);
  await form.fill({ Name: "   ", Industry: "Retail" });
  await form.box.getByRole("button", { name: "Save" }).click();

  await expect(form.box.getByRole("alert")).toHaveText("Name is required");
  await expect(form.field("Industry")).toHaveValue("Retail");
  await form.press("Cancel");
  // The browser logs the refused request.
  expect(problems.splice(0)).toEqual([expect.stringContaining("422")]);
});

test("an organization's own page can edit and delete it", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Cedar Health Group" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cedar Health Group");

  const form = dialog(page);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await form.fill({ Notes: "Renewal due in spring." });
  await form.press("Save");
  await expect(page.getByText("Renewal due in spring.")).toBeVisible();

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await form.press("Delete");
  await expect(page).toHaveURL(/\/organizations$/);
  await expect(table(page, "organizations").rows).toHaveCount(11);
});

test("contacts: add, search, sort, edit and delete", async ({ page }) => {
  await page.goto("/contacts");
  const contacts = table(page, "contacts");
  const form = dialog(page);
  await expect(contacts.rows).toHaveCount(30);

  await contacts.add();
  await form.fill({ Name: "Aaron Aardvark", "Job title": "Buyer", Email: "aaron@cedar.example" });
  await form.field("Status").selectOption("Qualified");
  await form.field("Organization").selectOption("Cedar Health Group");
  await form.press("Save");
  await expect(contacts.rows).toHaveCount(31);

  await contacts.search("aardvark");
  await expect(contacts.rows).toHaveText([/Aaron Aardvark.*Cedar Health Group.*Buyer.*Qualified/]);
  await contacts.search("");

  await contacts.sortBy("Name");
  await expect(contacts.names.first()).toContainText("Aaron Aardvark");
  await contacts.sortBy("Name");
  await expect(contacts.names.first()).toContainText("Zoe Carter");
  // By status in order: leads first, then qualified, then customers.
  await contacts.sortBy("Status");
  await expect(contacts.rows.first()).toContainText("Lead");
  await expect(contacts.rows.last()).toContainText("Customer");

  await contacts.edit("Aaron Aardvark");
  await form.field("Status").selectOption("Customer");
  await form.press("Save");
  await page.reload();
  await expect(contacts.row("Aaron Aardvark")).toContainText("Customer");

  // Priya has deals, which stay, and an activity of their own, which goes.
  await contacts.delete("Priya Nair");
  await expect(form.box).toContainText("This also deletes 1 activity.");
  await expect(form.box).toContainText("3 deals stay, with no main contact.");
  await form.press("Delete");
  await page.reload();
  await expect(contacts.rows).toHaveCount(30);
  await expect(contacts.row("Priya Nair")).toHaveCount(0);

  await page.goto("/deals");
  await page.getByRole("link", { name: "Route planning" }).click();
  await expect(page.locator(".details")).toContainText("Main contactNone");
});

test("deals: add, search, sort, edit and delete", async ({ page }) => {
  await page.goto("/deals");
  const deals = table(page, "deals");
  const form = dialog(page);
  await expect(deals.rows).toHaveCount(44);

  await deals.add();
  await form.fill({ Name: "Aviary system", "Value in dollars": "99000" });
  await form.field("Organization").selectOption("Fern Creative");
  await form.field("Main contact").selectOption("Zoe Carter");
  await form.press("Save");
  await expect(deals.row("Aviary system")).toContainText("New$99,00010%");

  await deals.search("99,000");
  await expect(deals.names).toHaveText(["Aviary system"]);
  await deals.search("");

  // By amount: as text, 11200 would come before 6200.
  await deals.sortBy("Value");
  await expect(deals.names.first()).toHaveText("Spring menu rollout");
  await deals.sortBy("Value");
  await expect(deals.names.first()).toHaveText("Aviary system");
  await deals.sortBy("Close date");
  const firstByDate = await deals.names.first().innerText();
  await deals.sortBy("Close date");
  await expect(deals.names.last()).toHaveText(firstByDate);

  await deals.edit("Aviary system");
  await form.field("Stage").selectOption("Proposal");
  await form.fill({ "Value in dollars": "120000" });
  await form.press("Save");
  await page.reload();
  await expect(deals.row("Aviary system")).toContainText("Proposal$120,00050%");

  await deals.delete("Route planning");
  await expect(form.box).toContainText("This also deletes 2 activities.");
  await form.press("Delete");
  await page.reload();
  await expect(deals.rows).toHaveCount(44);
  await expect(deals.row("Route planning")).toHaveCount(0);
});

test("the tables on record pages add, search, sort, edit and delete", async ({ page }) => {
  await page.goto("/organizations");
  await page.getByRole("link", { name: "Cedar Health Group" }).click();
  const contacts = table(page, "Contacts");
  const deals = table(page, "Deals");
  const form = dialog(page);
  await expect(contacts.rows).toHaveCount(3);

  // Adding from here fills in the organization.
  await contacts.add();
  await expect(form.field("Organization")).toHaveValue("2");
  await form.fill({ Name: "Aaron Aardvark" });
  await form.press("Save");
  await expect(contacts.rows).toHaveCount(4);
  await contacts.search("aard");
  await expect(contacts.rows).toHaveCount(1);
  await contacts.search("");
  await contacts.sortBy("Name");
  await expect(contacts.names.first()).toContainText("Aaron Aardvark");
  await contacts.edit("Aaron Aardvark");
  await form.fill({ Name: "Abel Aardvark" });
  await form.press("Save");
  await contacts.delete("Abel Aardvark");
  await form.press("Delete");
  await expect(contacts.rows).toHaveCount(3);

  const before = await deals.rows.count();
  await deals.add();
  await expect(form.field("Organization")).toHaveValue("2");
  await form.fill({ Name: "Ward rota", "Value in dollars": "1000" });
  await form.press("Save");
  await expect(deals.rows).toHaveCount(before + 1);
  await deals.search("rota");
  await expect(deals.rows).toHaveCount(1);
  await deals.search("");
  await deals.sortBy("Value");
  await expect(deals.names.first()).toHaveText("Ward rota");
  await deals.edit("Ward rota");
  await form.fill({ "Value in dollars": "2000" });
  await form.press("Save");
  await expect(deals.row("Ward rota")).toContainText("$2,000");
  await deals.delete("Ward rota");
  await form.press("Delete");
  await expect(deals.rows).toHaveCount(before);

  // From a contact's page, a new deal has that contact and their organization.
  await contacts.region.getByRole("link", { name: "Amara Okafor" }).click();
  const theirs = table(page, "Deals");
  await theirs.add();
  await expect(form.field("Organization")).toHaveValue("2");
  await expect(form.field("Main contact")).toHaveValue("4");
  await form.fill({ Name: "Ward rota", "Value in dollars": "1000" });
  await form.press("Save");
  await expect(theirs.row("Ward rota")).toContainText("Cedar Health Group");
});

test("a record's own page can edit and delete it", async ({ page }) => {
  const form = dialog(page);
  for (const [list, name] of [
    ["contacts", "Zoe Carter"],
    ["deals", "Donor portal"],
  ]) {
    await page.goto(`/${list}`);
    await page.getByRole("link", { name }).click();
    await page.getByRole("button", { name: "Edit", exact: true }).first().click();
    await form.fill({ Name: `${name} renamed` });
    await form.press("Save");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`${name} renamed`);

    await page.getByRole("button", { name: "Delete", exact: true }).first().click();
    await form.press("Delete");
    await expect(page).toHaveURL(new RegExp(`/${list}$`));
    await expect(page.getByRole("link", { name: `${name} renamed` })).toHaveCount(0);
  }
});
