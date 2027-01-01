import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Dashboard, FollowUp } from "../api/types";
import { StatCards } from "./StatCards";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

function followUp(id: number, who: string, date: string, overdue = true): FollowUp {
  return {
    kind: "activity",
    id,
    type: "call",
    contact_id: id,
    deal_id: null,
    deal_name: null,
    description: `Call ${who}`,
    happened_at: "2026-05-01T09:00:00",
    follow_up_date: date,
    done: false,
    overdue,
    who,
    about: null,
  };
}

const DATA: Dashboard = {
  today: "2026-06-15",
  open_count: 3,
  open_value: 40000,
  expected_revenue: 10000,
  won_this_month: 6000,
  won_last_month: 5000,
  monthly: [
    { month: "2026-04", revenue: 0, count: 0 },
    { month: "2026-05", revenue: 5000, count: 1 },
    { month: "2026-06", revenue: 6000, count: 1 },
  ],
  stages: [{ stage: "New", count: 3, value: 40000, expected: 10000 }],
  funnel: [],
  follow_ups: [
    followUp(1, "Maria Lopez", "2026-06-01"),
    followUp(2, "Ben Okafor", "2026-06-09"),
    followUp(3, "Priya Shah", "2026-06-20", false),
  ],
  recent: [],
};

function show(changes: Partial<Dashboard> = {}) {
  render(<StatCards data={{ ...DATA, ...changes }} />);
}

const card = (name: string) => screen.getByRole("region", { name });

describe("StatCards", () => {
  it("shows the open pipeline and how many deals make it up", () => {
    show();

    expect(card("Open pipeline")).toHaveTextContent("$40,000");
    expect(card("Open pipeline")).toHaveTextContent("3 open deals");
  });

  it("shows expected revenue and its share of the open value", () => {
    show();

    expect(card("Expected revenue")).toHaveTextContent("$10,000");
    expect(card("Expected revenue")).toHaveTextContent("25% of open value");
  });

  it("says when there are no open deals, rather than giving a share of nothing", () => {
    show({ open_count: 0, open_value: 0, expected_revenue: 0 });

    expect(card("Open pipeline")).toHaveTextContent("0 open deals");
    expect(card("Expected revenue")).toHaveTextContent("No open deals");
    expect(card("Expected revenue")).not.toHaveTextContent("%");
  });

  it.each([
    [6000, 5000, "Up 20% vs May"],
    [3000, 4000, "Down 25% vs May"],
    [4000, 4000, /\b0% vs May/],
    [0, 4000, "Down 100% vs May"],
    [3000, 0, "Nothing won in May"],
  ])("compares %d won this month with %d last month", (now, before, words) => {
    show({ won_this_month: now, won_last_month: before });

    expect(card("Won this month")).toHaveTextContent(words);
  });

  it("counts the overdue follow-ups, with the oldest due date and who they are with", () => {
    show();
    const overdue = within(card("Overdue follow-ups"));

    expect(overdue.getByText("2")).toBeInTheDocument();
    expect(card("Overdue follow-ups")).toHaveTextContent("Oldest was due 1 Jun");
    expect(overdue.getByText("ML")).toBeInTheDocument();
    expect(overdue.getByText("BO")).toBeInTheDocument();
    // Due later, so not overdue.
    expect(overdue.queryByText("PS")).not.toBeInTheDocument();
  });

  it("gives the year of an oldest due date from another year", () => {
    show({ follow_ups: [followUp(1, "Maria Lopez", "2025-12-30")] });

    expect(card("Overdue follow-ups")).toHaveTextContent("due 30 Dec 2025");
  });

  it("shows each person once, and at most three of them", () => {
    const names = ["Maria Lopez", "Maria Lopez", "Ben Okafor", "Priya Shah", "Tom Webb"];
    show({ follow_ups: names.map((name, i) => followUp(i, name, "2026-06-01")) });
    const overdue = within(card("Overdue follow-ups"));

    expect(overdue.getByText("5")).toBeInTheDocument();
    expect(overdue.getAllByText("ML")).toHaveLength(1);
    expect(overdue.getByText("BO")).toBeInTheDocument();
    expect(overdue.getByText("PS")).toBeInTheDocument();
    expect(overdue.queryByText("TW")).not.toBeInTheDocument();
  });

  it("says when nothing is overdue", () => {
    show({ follow_ups: [followUp(3, "Priya Shah", "2026-06-20", false)] });

    expect(within(card("Overdue follow-ups")).getByText("0")).toBeInTheDocument();
    expect(card("Overdue follow-ups")).toHaveTextContent("Nothing overdue");
    expect(screen.queryByText("PS")).not.toBeInTheDocument();
  });
});
