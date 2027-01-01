import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FollowUp } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { FollowUps } from "./FollowUps";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

const QUOTE: FollowUp = {
  kind: "activity",
  id: 1,
  type: "email",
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
};

const DEMO: FollowUp = {
  ...QUOTE,
  id: 2,
  type: "call",
  contact_id: 8,
  deal_id: null,
  deal_name: null,
  description: "Book a demo",
  follow_up_date: "2026-06-20",
  overdue: false,
  who: "Ben Okafor",
  about: null,
};

const task = (description: string) => within(screen.getByText(description).closest("li")!);

describe("FollowUps", () => {
  it("lists each follow-up in the order given, with its date and whether it is overdue", () => {
    fakeServer();
    renderInApp(<FollowUps followUps={[QUOTE, DEMO]} />);

    const [first, second] = screen.getAllByRole("listitem");
    expect(first).toHaveTextContent("Send the quote");
    expect(first).toHaveTextContent("Overdue 12 Jun");
    expect(second).toHaveTextContent("Book a demo");
    expect(second).toHaveTextContent("Due 20 Jun");
    expect(second).not.toHaveTextContent("Overdue");
    expect(screen.getByText("1 overdue")).toBeInTheDocument();
  });

  it("links a deal's follow-up to the deal and a contact's to the contact", () => {
    fakeServer();
    renderInApp(<FollowUps followUps={[QUOTE, DEMO]} />);

    expect(task("Send the quote").getByRole("link", { name: "Maria Lopez, Pumps" })).toHaveAttribute(
      "href",
      "/deals/4",
    );
    expect(task("Book a demo").getByRole("link", { name: "Ben Okafor" })).toHaveAttribute(
      "href",
      "/contacts/8",
    );
  });

  it("has no overdue count when nothing is overdue", () => {
    fakeServer();
    renderInApp(<FollowUps followUps={[DEMO]} />);

    expect(screen.queryByText(/overdue/i)).not.toBeInTheDocument();
  });

  it("says when there is nothing due, and where to add a follow-up", () => {
    fakeServer();
    renderInApp(<FollowUps followUps={[]} />);

    expect(screen.getByText(/Nothing is due in the next 14 days/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "contact" })).toHaveAttribute("href", "/contacts");
    expect(screen.getByRole("link", { name: "deal" })).toHaveAttribute("href", "/deals");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("marks a follow-up done, sending the activity back as done", async () => {
    const sent = fakeServer();
    renderInApp(<FollowUps followUps={[QUOTE, DEMO]} />);

    await userEvent.click(screen.getByRole("button", { name: "Mark done: Send the quote" }));

    await waitFor(() =>
      expect(sent).toContainEqual({
        method: "PUT",
        path: "/activities/1",
        body: {
          type: "email",
          contact_id: null,
          deal_id: 4,
          description: "Send the quote",
          happened_at: "2026-06-10T09:00:00",
          follow_up_date: "2026-06-12",
          done: true,
        },
      }),
    );
  });

  it("takes no second click while one is being saved", async () => {
    // A save that never finishes.
    vi.stubGlobal("fetch", () => new Promise<Response>(() => {}));
    renderInApp(<FollowUps followUps={[QUOTE, DEMO]} />);

    await userEvent.click(screen.getByRole("button", { name: "Mark done: Send the quote" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Mark done: Book a demo" })).toBeDisabled(),
    );
    expect(screen.getByRole("button", { name: "Mark done: Send the quote" })).toBeDisabled();
  });

  it("says why when it could not be saved", async () => {
    const detail = "That activity no longer exists.";
    fakeServer({ "PUT /activities/1": new Response(JSON.stringify({ detail }), { status: 404 }) });
    renderInApp(<FollowUps followUps={[QUOTE]} />);

    await userEvent.click(screen.getByRole("button", { name: "Mark done: Send the quote" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(detail);
    expect(screen.getByRole("button", { name: "Mark done: Send the quote" })).toBeEnabled();
  });
});
