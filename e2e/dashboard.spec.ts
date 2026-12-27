// Success criterion 6: the dashboard's figures match the records.
import type { APIRequestContext, Page } from "@playwright/test";
import { money } from "../frontend/src/lib/format";
import { expect, test } from "./app";
import { dialog, table } from "./ui";

type Deal = { stage: string; value: number; probability: number; close_date: string };

const OPEN = ["New", "Qualified", "Proposal", "Negotiation"];

/** A day near today, as a date input wants it. */
function day(fromToday: number): string {
  const date = new Date();
  date.setDate(date.getDate() + fromToday);
  return date.toLocaleDateString("sv");
}

/** The figures, worked out here from the list of deals. */
async function workedOut(request: APIRequestContext) {
  const deals: Deal[] = await (await request.get("/api/deals")).json();
  const sum = (some: Deal[]) => some.reduce((total, deal) => total + deal.value, 0);
  const open = deals.filter((deal) => OPEN.includes(deal.stage));
  const won = deals.filter((deal) => deal.stage === "Won");
  return {
    open: money(sum(open)),
    openCount: open.length,
    expected: money(open.reduce((total, d) => total + d.value * d.probability, 0) / 100),
    thisMonth: money(sum(won.filter((deal) => deal.close_date.slice(0, 7) === day(0).slice(0, 7)))),
    // The sample data puts all of its won deals in the last twelve months.
    year: money(sum(won)),
    wonCount: won.length,
    stages: OPEN.map((stage) => money(sum(open.filter((deal) => deal.stage === stage)))),
  };
}

const card = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function expectToMatch(page: Page, figures: Awaited<ReturnType<typeof workedOut>>) {
  await expect(card(page, "Open pipeline")).toContainText(figures.open);
  await expect(card(page, "Open pipeline")).toContainText(`${figures.openCount} open deals`);
  await expect(card(page, "Expected revenue")).toContainText(figures.expected);
  await expect(card(page, "Won this month")).toContainText(figures.thisMonth);
  await expect(card(page, "Revenue won per month")).toContainText(figures.year);
  await expect(card(page, "Deals won per month")).toContainText(`${figures.wonCount}deals won`);
  const legend = card(page, "Open pipeline by stage").locator("li");
  await expect(legend).toContainText(figures.stages);
}

test("the figures are those of the records", async ({ page }) => {
  await page.goto("/");

  await expectToMatch(page, await workedOut(page.request));
});

test("every chart is on screen", async ({ page }) => {
  await page.goto("/");

  await expect(card(page, "Revenue won per month").locator(".recharts-area-curve")).toBeVisible();
  await expect(card(page, "Deals won per month").locator(".recharts-bar-rectangle")).toHaveCount(12);
  await expect(card(page, "Open pipeline by stage").locator(".recharts-pie-sector")).toHaveCount(4);
  await expect(card(page, "Sales funnel").locator(".funnel path")).toHaveCount(5);
  await expect(card(page, "Won this month").locator(".recharts-line-curve")).toBeVisible();

  // Pointing at a chart gives the figure for that month.
  await card(page, "Deals won per month").locator(".recharts-bar-rectangle").last().hover();
  await expect(card(page, "Deals won per month").locator(".chart-tip")).toContainText("won");
});

test("winning a deal and adding a follow-up change the dashboard", async ({ page }) => {
  await page.goto("/");
  const before = await workedOut(page.request);
  await expectToMatch(page, before);

  await page.getByRole("link", { name: "Deals", exact: true }).click();
  await table(page, "deals").edit("Route planning");
  const form = dialog(page);
  await form.field("Stage").selectOption("Won");
  await form.press("Save");
  await page.getByRole("link", { name: "Route planning" }).click();
  await page.getByRole("button", { name: "Log activity" }).click();
  await form.fill({ Description: "Send the welcome pack", "Follow-up date (optional)": day(2) });
  await form.press("Save");
  await page.getByRole("link", { name: "Dashboard" }).click();

  const after = await workedOut(page.request);
  expect(after.open).not.toBe(before.open);
  expect(after.thisMonth).not.toBe(before.thisMonth);
  await expectToMatch(page, after);
  const followUps = card(page, "Follow-ups");
  await expect(followUps).toContainText("Send the welcome pack");
  await expect(card(page, "Recent activity")).toContainText("Moved from Negotiation to Won");
});

test("follow-ups are listed as overdue or upcoming until marked done", async ({ page }) => {
  await page.goto("/");
  const followUps = card(page, "Follow-ups");
  const overdue = card(page, "Overdue follow-ups").locator(".stat-value");
  const tasks = followUps.locator(".task");
  await expect(overdue).toHaveText("2");
  const count = await tasks.count();

  // Overdue ones come first, and say so.
  await expect(tasks.nth(0)).toContainText("Overdue");
  await expect(tasks.nth(1)).toContainText("Overdue");
  await expect(tasks.nth(2)).toContainText("Due ");

  await followUps.getByRole("button", { name: "Mark done: Send revised quote" }).click();

  await expect(tasks).toHaveCount(count - 1);
  await expect(overdue).toHaveText("1");
  await page.reload();
  await expect(tasks).toHaveCount(count - 1);
});
