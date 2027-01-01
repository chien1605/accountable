// The page as a whole. The charts are tested on their own, and are not drawn here.
import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Dashboard as Data } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { Dashboard } from "./Dashboard";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

const DATA: Data = {
  today: "2026-06-15",
  open_count: 3,
  open_value: 40000,
  expected_revenue: 16000,
  won_this_month: 6000,
  won_last_month: 5000,
  monthly: [
    { month: "2026-04", revenue: 2500, count: 1 },
    { month: "2026-05", revenue: 5000, count: 2 },
    { month: "2026-06", revenue: 6000, count: 1 },
  ],
  stages: [
    { stage: "New", count: 2, value: 10000, expected: 1000 },
    { stage: "Qualified", count: 0, value: 0, expected: 0 },
    { stage: "Proposal", count: 1, value: 30000, expected: 15000 },
    { stage: "Negotiation", count: 0, value: 0, expected: 0 },
  ],
  funnel: [
    { stage: "New", count: 7, value: 53500 },
    { stage: "Qualified", count: 5, value: 43500 },
    { stage: "Proposal", count: 5, value: 43500 },
    { stage: "Negotiation", count: 4, value: 13500 },
    { stage: "Won", count: 4, value: 13500 },
  ],
  follow_ups: [
    {
      kind: "activity",
      id: 1,
      type: "call",
      contact_id: null,
      deal_id: 4,
      deal_name: "Pumps",
      description: "Send the quote",
      happened_at: "2026-06-10T09:00:00",
      follow_up_date: "2026-06-12",
      done: false,
      overdue: true,
      who: "Maria Lopez",
      about: "Pumps",
    },
  ],
  recent: [
    {
      kind: "stage",
      id: 1,
      deal_id: 4,
      deal_name: "Pumps",
      from_stage: "New",
      to_stage: "Proposal",
      changed_at: "2026-06-09T12:00:00",
      about: "Pumps",
    },
  ],
};

async function show(changes: Partial<Data> = {}) {
  fakeServer({ "GET /dashboard": { ...DATA, ...changes } });
  renderInApp(<Dashboard />);
  await screen.findByRole("heading", { level: 1, name: "Dashboard" });
}

const panel = (name: string) => screen.getByRole("region", { name });

describe("Dashboard", () => {
  it("shows today's date and the panels in the order of the spec", async () => {
    await show();

    expect(screen.getByText("Monday 15 June 2026")).toBeInTheDocument();
    const names = screen.getAllByRole("region").map((region) => region.getAttribute("aria-label"));
    expect(names).toEqual([
      "Open pipeline",
      "Expected revenue",
      "Won this month",
      "Overdue follow-ups",
      "Revenue won per month",
      "Deals won per month",
      "Open pipeline by stage",
      "Sales funnel",
      "Follow-ups",
      "Recent activity",
    ]);
  });

  it("totals the revenue and the deals won over the months", async () => {
    await show();

    expect(panel("Revenue won per month")).toHaveTextContent(/\$13,500\s*won in total/);
    expect(panel("Deals won per month")).toHaveTextContent(/4\s*deals won/);
  });

  it("speaks of one deal in the singular", async () => {
    await show({ monthly: [DATA.monthly[0], { month: "2026-05", revenue: 0, count: 0 }] });

    expect(panel("Deals won per month")).toHaveTextContent(/1\s*deal won/);
  });

  it("gives each open stage's value, number of deals and expected revenue", async () => {
    await show();

    const stages = within(panel("Open pipeline by stage")).getAllByRole("listitem");

    expect(stages).toHaveLength(4);
    expect(stages[0]).toHaveTextContent(/New\s*\$10,000\s*2 deals, \$1,000 expected/);
    expect(stages[1]).toHaveTextContent(/Qualified\s*\$0\s*0 deals, \$0 expected/);
    expect(stages[2]).toHaveTextContent(/Proposal\s*\$30,000\s*1 deal, \$15,000 expected/);
    expect(stages[3]).toHaveTextContent(/Negotiation\s*\$0\s*0 deals, \$0 expected/);
  });

  it("draws the funnel, the follow-ups and the recent activity from the figures", async () => {
    await show();

    const funnel = within(panel("Sales funnel"));
    expect(funnel.getByRole("list", { name: "Value that reached each stage" })).toHaveTextContent("$53.5k");
    expect(within(panel("Follow-ups")).getByText("Send the quote")).toBeInTheDocument();
    expect(panel("Recent activity")).toHaveTextContent("Moved from New to Proposal");
  });

  it("offers to add a deal in place of an empty funnel", async () => {
    await show({ funnel: DATA.funnel.map((step) => ({ ...step, count: 0, value: 0 })) });

    const funnel = within(panel("Sales funnel"));

    expect(funnel.getByText(/No deals yet/)).toBeInTheDocument();
    expect(funnel.getByRole("link", { name: "Add a deal" })).toHaveAttribute("href", "/deals");
    expect(funnel.queryByRole("list")).not.toBeInTheDocument();
  });

  it("says when it cannot be loaded", async () => {
    const detail = "The figures could not be worked out.";
    fakeServer({ "GET /dashboard": new Response(JSON.stringify({ detail }), { status: 400 }) });

    renderInApp(<Dashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });
});
