import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal } from "../api/types";
import { App } from "../App";
import { fakeServer, renderInApp } from "../test/render";

const PUMPS: Deal = {
  id: 7,
  name: "Pumps",
  organization_id: 1,
  organization_name: "Acme",
  contact_id: 3,
  contact_name: "Ada",
  stage: "Proposal",
  value: 12500,
  probability: 65,
  close_date: "2027-01-16",
  position: 0,
  late: false,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

function open(changes: Partial<Deal> = {}, answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /deals/7": { ...PUMPS, ...changes },
    "GET /deals/7/timeline": [],
    "GET /deals": [],
    "GET /organizations": [{ id: 1, name: "Acme" }],
    "GET /contacts": [],
    "GET /deals/7/delete-impact": { deleted: { activities: 2 }, kept: {} },
    ...answers,
  });
  renderInApp(<App />, "/deals/7");
  return { sent, user: userEvent.setup() };
}

const opened = () => screen.findByRole("heading", { level: 1, name: "Pumps" });
const detail = (term: string) => screen.getByText(term, { selector: "dt" }).nextElementSibling;

describe("DealDetail", () => {
  it("shows the stage, links, value, probability and expected close date", async () => {
    open();
    await opened();

    expect(screen.getByText("Proposal")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/organizations/1");
    expect(screen.getByRole("link", { name: "Ada" })).toHaveAttribute("href", "/contacts/3");
    expect(detail("Value")).toHaveTextContent("$12,500");
    expect(detail("Probability")).toHaveTextContent("65%");
    expect(detail("Expected close")).toHaveTextContent("16 Jan 2027");
    expect(screen.queryByText("Late")).not.toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Deals" })).toHaveAttribute(
      "href",
      "/deals",
    );
  });

  it("says in words that a deal is late", async () => {
    open({ late: true, close_date: "2026-06-01" });
    await opened();

    expect(screen.getByText("Late")).toBeInTheDocument();
    expect(detail("Expected close")).toHaveTextContent("1 Jun");
  });

  it.each(["Won", "Lost"] as const)("calls the date of a %s deal the day it closed", async (stage) => {
    open({ stage, close_date: "2026-05-02", contact_id: null, contact_name: null });
    await opened();

    expect(detail("Closed")).toHaveTextContent("2 May");
    expect(screen.queryByText("Expected close")).not.toBeInTheDocument();
    expect(detail("Main contact")).toHaveTextContent("None");
  });

  it("logs an activity on the deal", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const dialog = within(screen.getByRole("dialog", { name: "Log activity" }));
    await user.type(dialog.getByLabelText("Description"), "Sent the quote");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/activities",
      body: { deal_id: 7, contact_id: null, description: "Sent the quote" },
    });
  });

  it("can be edited", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit deal" }));
    await dialog.findByRole("option", { name: "Acme" });
    await user.clear(dialog.getByLabelText("Value in dollars"));
    await user.type(dialog.getByLabelText("Value in dollars"), "9000");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "PUT")).toMatchObject({
      path: "/deals/7",
      body: { name: "Pumps", value: 9000, probability: 65 },
    });
  });

  it("goes back to the list once deleted", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Pumps?" }));
    await dialog.findByText("This also deletes 2 activities.");
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Deals" })).toBeInTheDocument();
    expect(sent).toContainEqual({ method: "DELETE", path: "/deals/7", body: undefined });
  });

  it("stays on the page when the delete is cancelled", async () => {
    const { user } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Pumps" })).toBeInTheDocument();
  });

  it("says when there is no such deal", async () => {
    open({}, { "GET /deals/7": new Response(JSON.stringify({ detail: "Deal not found" }), { status: 404 }) });

    expect(await screen.findByRole("alert")).toHaveTextContent("Deal not found");
  });
});
