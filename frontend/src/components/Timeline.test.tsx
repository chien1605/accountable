import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { TimelineEntry } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { Timeline } from "./Timeline";

const activity = {
  kind: "activity",
  type: "call",
  contact_id: null,
  deal_id: 4,
  deal_name: "Pumps",
  happened_at: "2026-06-10T09:00:00",
  follow_up_date: "2026-06-12",
  done: false,
} as const;

const ENTRIES: TimelineEntry[] = [
  { ...activity, id: 1, description: "Send the quote", overdue: true },
  { ...activity, id: 2, description: "Book a demo", overdue: false },
  {
    ...activity,
    id: 3,
    description: "Met at the fair",
    contact_id: 8,
    deal_id: null,
    deal_name: null,
    follow_up_date: null,
    overdue: false,
  },
  {
    kind: "stage",
    id: 1,
    deal_id: 4,
    deal_name: "Pumps",
    from_stage: "Proposal",
    to_stage: "Negotiation",
    changed_at: "2026-06-09T12:00:00",
  },
];

function show(resource: "contacts" | "deals") {
  const sent = fakeServer({ [`GET /${resource}/8/timeline`]: ENTRIES });
  renderInApp(<Timeline resource={resource} id={8} />);
  return sent;
}

async function entry(text: string) {
  return within((await screen.findByText(text)).closest("li")!);
}

describe("Timeline", () => {
  it("says overdue in words", async () => {
    show("deals");

    expect((await entry("Send the quote")).getByText(/Overdue 12 Jun/)).toHaveClass("alert");
    expect((await entry("Book a demo")).getByText(/^Due 12 Jun/)).not.toHaveClass("alert");
  });

  it("shows a change of stage, which cannot be edited", async () => {
    show("deals");

    const change = await entry("Moved from Proposal to Negotiation");

    expect(change.queryByRole("button")).not.toBeInTheDocument();
  });

  it("labels deal entries with the deal on a contact's timeline", async () => {
    show("contacts");

    for (const text of ["Send the quote", "Moved from Proposal to Negotiation"]) {
      expect((await entry(text)).getByRole("link", { name: "Pumps" })).toHaveAttribute(
        "href",
        "/deals/4",
      );
    }
    expect((await entry("Met at the fair")).queryByRole("link")).not.toBeInTheDocument();
  });

  it("has no deal labels on the deal's own timeline", async () => {
    show("deals");
    await screen.findByText("Send the quote");

    expect(screen.queryByRole("link", { name: "Pumps" })).not.toBeInTheDocument();
  });

  it("marks a follow-up done", async () => {
    const sent = show("deals");

    await userEvent.click(await screen.findByRole("button", { name: "Mark done: Send the quote" }));

    expect(sent.find((request) => request.method === "PUT")).toEqual({
      method: "PUT",
      path: "/activities/1",
      body: {
        type: "call",
        contact_id: null,
        deal_id: 4,
        description: "Send the quote",
        happened_at: "2026-06-10T09:00:00",
        follow_up_date: "2026-06-12",
        done: true,
      },
    });
  });
});
