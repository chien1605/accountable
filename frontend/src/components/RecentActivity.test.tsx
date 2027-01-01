import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { RecentEntry } from "../api/types";
import { renderInApp } from "../test/render";
import { RecentActivity } from "./RecentActivity";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

const ENTRIES: RecentEntry[] = [
  {
    kind: "stage",
    id: 1,
    deal_id: 4,
    deal_name: "Pumps",
    from_stage: "Proposal",
    to_stage: "Negotiation",
    changed_at: "2026-06-14T12:00:00",
    about: "Pumps",
  },
  {
    kind: "activity",
    id: 1,
    type: "note",
    contact_id: 8,
    deal_id: null,
    deal_name: null,
    description: "Met at the fair",
    happened_at: "2025-11-03T09:00:00",
    follow_up_date: null,
    done: false,
    overdue: false,
    about: "Ben Okafor",
  },
];

describe("RecentActivity", () => {
  it("shows a change of stage with its deal and day", () => {
    renderInApp(<RecentActivity entries={ENTRIES} />);

    const change = screen.getAllByRole("listitem")[0];

    expect(change).toHaveTextContent("Moved from Proposal to Negotiation");
    expect(change).toHaveTextContent("14 Jun");
    expect(within(change).getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/4");
  });

  it("shows an activity with its contact, and the year when it is not this one", () => {
    renderInApp(<RecentActivity entries={ENTRIES} />);

    const note = screen.getAllByRole("listitem")[1];

    expect(note).toHaveTextContent("Met at the fair");
    expect(note).toHaveTextContent("3 Nov 2025");
    expect(within(note).getByRole("link", { name: "Ben Okafor" })).toHaveAttribute("href", "/contacts/8");
  });

  it("says when nothing has happened", () => {
    renderInApp(<RecentActivity entries={[]} />);

    expect(screen.getByText("Nothing has happened yet.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });
});
