import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ContactDetail, Deal } from "../api/types";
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
  value: 5000,
  probability: 50,
  close_date: "2026-07-01",
  position: 0,
  late: false,
};

const ADA: ContactDetail = {
  id: 3,
  name: "Ada",
  status: "qualified",
  email: "ada@acme.example",
  phone: "555 0100",
  job_title: "Engineer",
  organization_id: 1,
  organization_name: "Acme",
  deals: [PUMPS],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

function open(answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /contacts/3": ADA,
    "GET /contacts/3/timeline": [],
    "GET /contacts": [ADA],
    "GET /organizations": [{ id: 1, name: "Acme" }],
    "GET /contacts/3/delete-impact": { deleted: { activities: 0 }, kept: { deals: 1 } },
    ...answers,
  });
  renderInApp(<App />, "/contacts/3");
  return { sent, user: userEvent.setup() };
}

const opened = () => screen.findByRole("heading", { level: 1, name: "Ada" });
const detail = (term: string) => screen.getByText(term, { selector: "dt" }).nextElementSibling;

describe("ContactDetail", () => {
  it("shows the status, organization, job title, email and phone", async () => {
    open();
    await opened();

    expect(screen.getByText("Qualified")).toBeInTheDocument();
    expect(within(detail("Organization") as HTMLElement).getByRole("link")).toHaveAttribute(
      "href",
      "/organizations/1",
    );
    expect(detail("Job title")).toHaveTextContent("Engineer");
    expect(detail("Email")).toHaveTextContent("ada@acme.example");
    expect(detail("Phone")).toHaveTextContent("555 0100");
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Contacts" })).toHaveAttribute(
      "href",
      "/contacts",
    );
  });

  it("shows their deals and an empty timeline", async () => {
    open();
    await opened();

    const deals = within(screen.getByRole("region", { name: "Deals" }));

    expect(deals.getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/7");
    // A contact's deals can be at different organizations, so each row names its own.
    expect(deals.getByRole("link", { name: "Acme" })).toBeInTheDocument();
    expect(await screen.findByText("Nothing has happened yet.")).toBeInTheDocument();
  });

  it("says what has not been filled in", async () => {
    open({
      "GET /contacts/3": {
        ...ADA,
        email: "",
        phone: "",
        job_title: "",
        organization_id: null,
        organization_name: null,
        deals: [],
      },
    });
    await opened();

    expect(detail("Organization")).toHaveTextContent("None");
    expect(detail("Job title")).toHaveTextContent("Not set");
    expect(detail("Email")).toHaveTextContent("Not set");
    expect(detail("Phone")).toHaveTextContent("Not set");
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
  });

  it("links a deal added here to the contact and their organization", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Add deal" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add deal" }));
    await dialog.findByRole("option", { name: "Acme" });
    await dialog.findByRole("option", { name: "Ada" });
    await user.type(dialog.getByLabelText("Name"), "Valves");
    await user.type(dialog.getByLabelText("Value in dollars"), "800");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/deals",
      body: { name: "Valves", organization_id: 1, contact_id: 3 },
    });
  });

  it("logs an activity on the contact", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const dialog = within(screen.getByRole("dialog", { name: "Log activity" }));
    await user.type(dialog.getByLabelText("Description"), "Rang about pumps");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/activities",
      body: { contact_id: 3, deal_id: null, description: "Rang about pumps" },
    });
  });

  it("can be edited", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit contact" }));
    await user.selectOptions(dialog.getByLabelText("Status"), "Customer");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "PUT")).toMatchObject({
      path: "/contacts/3",
      body: { name: "Ada", status: "customer", organization_id: 1 },
    });
  });

  it("goes back to the list once deleted", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Ada?" }));
    await dialog.findByText("1 deal stays, with no main contact.");
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Contacts" })).toBeInTheDocument();
    expect(sent).toContainEqual({ method: "DELETE", path: "/contacts/3", body: undefined });
  });

  it("stays on the page when the delete is cancelled", async () => {
    const { user } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Ada" })).toBeInTheDocument();
  });

  it("says when there is no such contact", async () => {
    open({
      "GET /contacts/3": new Response(JSON.stringify({ detail: "Contact not found" }), { status: 404 }),
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Contact not found");
  });
});
