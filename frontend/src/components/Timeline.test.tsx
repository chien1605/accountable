import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

function show(resource: "contacts" | "deals", answers: Record<string, unknown> = {}) {
  const sent = fakeServer(answers);
  answers[`GET /${resource}/8/timeline`] ??= ENTRIES;
  renderInApp(<Timeline resource={resource} id={8} />);
  return sent;
}

async function entry(text: string) {
  return within((await screen.findByText(text)).closest("li")!);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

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
      expect((await entry(text)).getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/4");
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

  it("shows what happened and when, in the order the server gives", async () => {
    show("deals");
    await screen.findByText("Send the quote");

    const items = screen.getAllByRole("listitem");

    expect(items).toHaveLength(4);
    expect(items[0]).toHaveTextContent("Send the quoteCall, 10 Jun, 09:00");
    expect(items[3]).toHaveTextContent("Moved from Proposal to Negotiation9 Jun");
  });

  it("says when nothing has happened", async () => {
    show("deals", { "GET /deals/8/timeline": [] });

    expect(await screen.findByText("Nothing has happened yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Log activity" })).toBeInTheDocument();
  });

  it("says when it cannot be loaded", async () => {
    const gone = new Response(JSON.stringify({ detail: "Deal not found" }), { status: 404 });
    show("deals", { "GET /deals/8/timeline": gone });

    expect(await screen.findByRole("alert")).toHaveTextContent("Deal not found");
  });

  it("shows a follow-up as done once it is marked", async () => {
    const answers: Record<string, unknown> = {};
    show("deals", answers);
    const button = await screen.findByRole("button", { name: "Mark done: Send the quote" });
    expect((await entry("Met at the fair")).queryByRole("button", { name: /^Mark done/ })).toBeNull();

    answers["GET /deals/8/timeline"] = [{ ...ENTRIES[0], done: true, overdue: false }];
    await userEvent.click(button);

    expect(await screen.findByText("Followed up 12 Jun")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Mark done/ })).not.toBeInTheDocument();
  });

  it("says why a follow-up could not be marked done", async () => {
    const locked = new Response(JSON.stringify({ detail: "The database is locked" }), { status: 500 });
    show("deals", { "PUT /activities/1": locked });

    await userEvent.click(await screen.findByRole("button", { name: "Mark done: Send the quote" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The database is locked");
  });

  it.each([
    ["contacts", { contact_id: 8, deal_id: null }],
    ["deals", { contact_id: null, deal_id: 8 }],
  ] as const)("logs an activity against the record, from %s", async (resource, link) => {
    const sent = show(resource);

    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await userEvent.type(screen.getByLabelText("Description"), "Agreed terms");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/activities",
      body: { ...link, description: "Agreed terms" },
    });
  });

  it("edits an activity", async () => {
    const sent = show("deals");

    await userEvent.click(await screen.findByRole("button", { name: "Edit Send the quote" }));
    const form = within(screen.getByRole("dialog", { name: "Edit activity" }));
    await userEvent.type(form.getByLabelText("Description"), " again");
    await userEvent.click(form.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "PUT")).toMatchObject({
      path: "/activities/1",
      body: { description: "Send the quote again" },
    });
  });

  it("asks before deleting an activity", async () => {
    const answers: Record<string, unknown> = {};
    const sent = show("deals", answers);

    await userEvent.click(await screen.findByRole("button", { name: "Delete Send the quote" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete this activity?" }));
    expect(sent.map((request) => request.method)).toEqual(["GET"]);

    answers["GET /deals/8/timeline"] = ENTRIES.slice(1);
    await userEvent.click(dialog.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByText("Send the quote")).not.toBeInTheDocument());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent).toContainEqual({ method: "DELETE", path: "/activities/1", body: undefined });
  });
});
