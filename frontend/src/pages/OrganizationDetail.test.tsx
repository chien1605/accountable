import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Contact, Deal, OrganizationDetail } from "../api/types";
import { App } from "../App";
import { fakeServer, renderInApp } from "../test/render";

const ADA: Contact = {
  id: 3,
  name: "Ada",
  status: "lead",
  email: "",
  phone: "",
  job_title: "",
  organization_id: 1,
  organization_name: "Acme",
};

const PUMPS: Deal = {
  id: 7,
  name: "Pumps",
  organization_id: 1,
  organization_name: "Acme",
  contact_id: null,
  contact_name: null,
  stage: "Proposal",
  value: 5000,
  probability: 50,
  close_date: "2026-07-01",
  position: 0,
  late: false,
};

const ACME: OrganizationDetail = {
  id: 1,
  name: "Acme",
  website: "acme.example",
  industry: "Mining",
  notes: "Met at the fair",
  contacts: [ADA],
  deals: [PUMPS],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

function open(answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /organizations/1": ACME,
    "GET /organizations": [{ id: 1, name: "Acme" }],
    "GET /contacts": [],
    "GET /organizations/1/delete-impact": { deleted: { deals: 1 }, kept: { contacts: 1 } },
    ...answers,
  });
  renderInApp(<App />, "/organizations/1");
  return { sent, user: userEvent.setup() };
}

const opened = () => screen.findByRole("heading", { level: 1, name: "Acme" });
const detail = (term: string) => screen.getByText(term, { selector: "dt" }).nextElementSibling;

describe("OrganizationDetail", () => {
  it("shows the industry, website and notes", async () => {
    open();
    await opened();

    expect(detail("Industry")).toHaveTextContent("Mining");
    expect(screen.getByRole("link", { name: "acme.example" })).toHaveAttribute(
      "href",
      "https://acme.example",
    );
    expect(detail("Notes")).toHaveTextContent("Met at the fair");
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Organizations" })).toHaveAttribute(
      "href",
      "/organizations",
    );
  });

  it("says what has not been filled in, and what there is nothing of", async () => {
    open({
      "GET /organizations/1": {
        ...ACME,
        website: "",
        industry: "",
        notes: "",
        contacts: [],
        deals: [],
      },
    });
    await opened();

    expect(detail("Industry")).toHaveTextContent("Not set");
    expect(detail("Website")).toHaveTextContent("Not set");
    expect(detail("Notes")).toHaveTextContent("None");
    expect(screen.getByText("No contacts yet.")).toBeInTheDocument();
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
  });

  it("lists its contacts and deals, without repeating its name on each row", async () => {
    open();
    await opened();

    const contacts = within(screen.getByRole("region", { name: "Contacts" }));
    const deals = within(screen.getByRole("region", { name: "Deals" }));

    expect(contacts.getByRole("link", { name: "Ada" })).toHaveAttribute("href", "/contacts/3");
    expect(deals.getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/7");
    expect(screen.queryByRole("button", { name: "Organization" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Acme" })).not.toBeInTheDocument();
  });

  it("links a contact added here to the organization", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Add contact" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add contact" }));
    await dialog.findByRole("option", { name: "Acme" });
    await user.type(dialog.getByLabelText("Name"), "Grace");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/contacts",
      body: { name: "Grace", organization_id: 1 },
    });
  });

  it("links a deal added here to the organization", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Add deal" }));
    const dialog = within(screen.getByRole("dialog", { name: "Add deal" }));
    await dialog.findByRole("option", { name: "Acme" });
    await user.type(dialog.getByLabelText("Name"), "Valves");
    await user.type(dialog.getByLabelText("Value in dollars"), "800");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "POST")).toMatchObject({
      path: "/deals",
      body: { name: "Valves", organization_id: 1, contact_id: null, stage: "New", value: 800 },
    });
  });

  it("can be edited", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit organization" }));
    await user.type(dialog.getByLabelText("Name"), " Group");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent.find((request) => request.method === "PUT")).toMatchObject({
      path: "/organizations/1",
      body: { name: "Acme Group", industry: "Mining" },
    });
  });

  it("goes back to the list once deleted", async () => {
    const { user, sent } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Acme?" }));
    await dialog.findByText("This also deletes 1 deal.");
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    expect(await screen.findByRole("heading", { level: 1, name: "Organizations" })).toBeInTheDocument();
    expect(sent).toContainEqual({ method: "DELETE", path: "/organizations/1", body: undefined });
  });

  it("stays on the page when the delete is cancelled", async () => {
    const { user } = open();
    await opened();

    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Acme" })).toBeInTheDocument();
  });

  it("says when there is no such organization", async () => {
    open({
      "GET /organizations/1": new Response(JSON.stringify({ detail: "Organization not found" }), {
        status: 404,
      }),
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("Organization not found");
  });
});
