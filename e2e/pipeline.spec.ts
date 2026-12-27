// Success criterion 4: the pipeline board.
import type { Locator, Page } from "@playwright/test";
import { formatDate, today } from "../frontend/src/lib/format";
import { expect, test } from "./app";
import { drag } from "./drag";
import { dialog, table } from "./ui";

function column(page: Page, stage: string) {
  const region = page.getByRole("region", { name: stage, exact: true });
  return {
    region,
    cards: region.locator(".cards > li"),
    names: region.locator(".deal-name"),
    value: region.locator(".column-value"),
    expected: region.locator(".column-expected"),
    list: region.locator(".cards"),
    card: (name: string) => region.locator(".cards > li").filter({ hasText: name }),
  };
}

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (!found) throw new Error(`${locator} is not on screen`);
  return found;
}

async function middle(locator: Locator) {
  const { x, y, width, height } = await box(locator);
  return { x: x + width / 2, y: y + height / 2 };
}

/** The empty part of a column, near its foot. */
async function foot(list: Locator) {
  const { x, y, width, height } = await box(list);
  return { x: x + width / 2, y: y + height - 30 };
}

/** Drags a card and waits for the server to have saved the move. */
async function move(page: Page, card: Locator, to: { x: number; y: number }) {
  const saved = page.waitForResponse((response) => response.url().endsWith("/move"));
  await drag(page, await middle(card), to);
  expect((await saved).status()).toBe(200);
}

const sum = (page: Page, label: string) =>
  page.locator(".sums div").filter({ hasText: label }).locator("dd");

test.beforeEach(async ({ page }) => {
  await page.goto("/pipeline");
  await expect(column(page, "New").cards).toHaveCount(5);
});

test("dragging across columns changes the stage and probability", async ({ page }) => {
  const proposal = column(page, "Proposal");

  await move(page, column(page, "New").card("Clinic scheduling"), await foot(proposal.list));

  await expect(proposal.card("Clinic scheduling")).toContainText("50%");
  await expect(column(page, "New").cards).toHaveCount(4);
  await page.getByRole("link", { name: "Deals", exact: true }).click();
  const row = table(page, "deals").row("Clinic scheduling");
  await expect(row).toContainText("Proposal");
  await expect(row).toContainText("50%");
});

test("a move to Won sets today's date and makes the contact a customer", async ({ page }) => {
  const won = column(page, "Won");

  await move(page, column(page, "New").card("Clinic scheduling"), await middle(won.cards.first()));

  await expect(won.names.first()).toHaveText("Clinic scheduling");
  await expect(won.cards.first()).toContainText(formatDate(today()));
  await expect(won.cards.first()).toContainText("100%");

  await won.card("Clinic scheduling").getByRole("link").click();
  const details = page.locator(".details");
  await expect(details).toContainText(`Closed${formatDate(today())}`);
  await details.getByRole("link", { name: "Daniel Price" }).click();
  await expect(page.getByRole("main")).toContainText("Customer");
});

test("a card stays where it is dropped, after a reload too", async ({ page }) => {
  const negotiation = column(page, "Negotiation");
  const fresh = column(page, "New");
  const staying = await negotiation.names.allTextContents();
  const [first, second, third, fourth, fifth] = await fresh.names.allTextContents();

  // On the empty space under the last card.
  await move(page, fresh.card(fifth), await foot(negotiation.list));
  await expect(negotiation.names).toHaveText([...staying, fifth]);

  // Lower down in its own column.
  await move(page, fresh.card(first), await middle(fresh.cards.nth(2)));
  await expect(fresh.names).toHaveText([second, third, first, fourth]);

  await page.reload();
  await expect(negotiation.names).toHaveText([...staying, fifth]);
  await expect(fresh.names).toHaveText([second, third, first, fourth]);
});

test("the totals change before the move is saved", async ({ page }) => {
  const proposal = column(page, "Proposal");
  await expect(proposal.value).toHaveText("$89,300");
  const open = await sum(page, "Open deals").textContent();
  const expected = await sum(page, "Expected revenue").textContent();

  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/deals/*/move", async (route) => {
    await held;
    await route.continue();
  });
  const saved = page.waitForResponse((response) => response.url().endsWith("/move"));
  await drag(
    page,
    await middle(column(page, "New").card("Clinic scheduling")),
    await foot(proposal.list),
  );

  // $14,000 more in Proposal, and its probability up from 10% to 50%.
  await expect(proposal.value).toHaveText("$103,300");
  await expect(sum(page, "Expected revenue")).not.toHaveText(expected!);
  await expect(sum(page, "Open deals")).toHaveText(open!);
  const stored = await (await page.request.get("/api/deals")).json();
  expect(stored.find((deal: { name: string }) => deal.name === "Clinic scheduling").stage).toBe(
    "New",
  );

  release();
  await saved;
  await page.reload();
  await expect(proposal.value).toHaveText("$103,300");
});

test("a move that cannot be saved puts the card back", async ({ page, problems }) => {
  const fresh = column(page, "New");
  const before = await fresh.names.allTextContents();
  await page.route("**/api/deals/*/move", (route) =>
    route.fulfill({ status: 500, json: { detail: "The disk is full." } }),
  );

  await drag(
    page,
    await middle(fresh.card("Clinic scheduling")),
    await foot(column(page, "Negotiation").list),
  );

  await expect(page.getByRole("alert")).toContainText(
    "The move was not saved, so the card has been put back. The disk is full.",
  );
  await expect(fresh.names).toHaveText(before);
  // The browser logs the failed request itself.
  expect(problems.splice(0)).toEqual([expect.stringContaining("500")]);
});

test("a deal added from a column starts at that stage", async ({ page }) => {
  const form = dialog(page);
  await page.getByRole("button", { name: "Add deal to Proposal" }).click();
  await expect(form.field("Stage")).toHaveValue("Proposal");
  await form.fill({ Name: "Fire doors", "Value in dollars": "4000" });
  await form.field("Organization").selectOption({ label: "Northfield Builders" });
  await form.press("Save");

  const proposal = column(page, "Proposal");
  await expect(proposal.names.last()).toHaveText("Fire doors");
  await expect(proposal.cards.last()).toContainText("50%");
  await expect(proposal.value).toHaveText("$93,300");
});

test("late deals are marked, in words as well as colour", async ({ page }) => {
  await expect(page.locator(".deal.late")).toHaveCount(2);
  for (const name of ["Point of sale refresh", "Studio booking system"]) {
    await expect(page.locator(".deal").filter({ hasText: name })).toContainText("Late, ");
  }
});

test("at 1280 wide, dragging in a long column works without warnings", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const won = column(page, "Won");
  const [first, second, third] = await won.names.allTextContents();
  // The board itself does not scroll, and all six columns fit.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);

  await move(page, won.cards.first(), await middle(won.cards.nth(2)));
  await expect(won.names.nth(0)).toHaveText(second);
  await expect(won.names.nth(2)).toHaveText(first);
  await expect(won.names.nth(1)).toHaveText(third);

  // A card from another column, into the middle of the long one.
  await move(page, column(page, "New").card("Clinic scheduling"), await middle(won.cards.nth(1)));
  await expect(won.card("Clinic scheduling")).toBeVisible();
});

test("the next card can be grabbed while the last is still settling", async ({ page }) => {
  const proposal = column(page, "Proposal");
  const negotiation = column(page, "Negotiation");
  // Every point is found first, so that nothing pauses between the two drags.
  const first = await middle(column(page, "New").card("Clinic scheduling"));
  const firstTo = await foot(proposal.list);
  const second = await middle(column(page, "Qualified").card("Solar monitoring"));
  const secondTo = await foot(negotiation.list);

  await drag(page, first, firstTo);
  await drag(page, second, secondTo);

  await expect(proposal.card("Clinic scheduling")).toBeVisible();
  await expect(negotiation.card("Solar monitoring")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(proposal.card("Clinic scheduling")).toBeVisible();
  await expect(negotiation.card("Solar monitoring")).toBeVisible();
});

test("a card can be moved with the keyboard", async ({ page }) => {
  // The library animates each step, and ignores a key pressed during one.
  const press = async (key: string) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(400);
  };
  await column(page, "New").card("Fleet tracking pilot").focus();
  const saved = page.waitForResponse((response) => response.url().endsWith("/move"));

  await press("Space");
  await press("ArrowRight");
  await press("Space");

  expect((await saved).status()).toBe(200);
  await expect(column(page, "Qualified").card("Fleet tracking pilot")).toBeVisible();
});
