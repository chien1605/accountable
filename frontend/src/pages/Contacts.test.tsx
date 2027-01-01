import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { Contact } from "../api/types";
import { App } from "../App";
import { fakeServer, renderInApp } from "../test/render";

function contact(id: number, changes: Partial<Contact>): Contact {
  return {
    id,
    name: "",
    status: "lead",
    email: "",
    phone: "",
    job_title: "",
    organization_id: null,
    organization_name: null,
    ...changes,
  };
}

// Longer than any real address, and without a break in it.
const LONG_EMAIL = `${"grace".repeat(12)}@navy.example`;

const ADA = contact(1, {
  name: "Ada",
  status: "customer",
  email: "ada@acme.example",
  job_title: "Engineer",
  organization_id: 4,
  organization_name: "Acme",
});
const GRACE = contact(2, { name: "Grace", status: "lead", email: LONG_EMAIL, job_title: "Admiral" });
const JOAN = contact(3, {
  name: "Joan",
  status: "qualified",
  email: "not-an-address",
  job_title: "Analyst",
  organization_id: 5,
  organization_name: "Birch",
});

function open(answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /contacts": [ADA, GRACE, JOAN],
    "GET /organizations": [],
    "GET /contacts/1/delete-impact": { deleted: { activities: 2 }, kept: { deals: 1 } },
    ...answers,
  });
  renderInApp(<App />, "/contacts");
  return { sent, user: userEvent.setup() };
}

const rowNames = () =>
  screen
    .getAllByRole("button", { name: /^Edit / })
    .map((button) => button.getAttribute("aria-label")!.replace("Edit ", ""));

async function rowOf(name: string) {
  return (await screen.findByRole("link", { name })).closest("tr")!;
}

describe("Contacts", () => {
  it("lists each contact with organization, job title, email and status", async () => {
    open();

    const row = await rowOf("Ada");

    expect(within(row).getByRole("link", { name: "Ada" })).toHaveAttribute("href", "/contacts/1");
    expect(within(row).getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/organizations/4");
    expect(row).toHaveTextContent("Engineer");
    expect(row).toHaveTextContent("ada@acme.example");
    expect(row).toHaveTextContent("Customer");
  });

  it("shows every address in full, however odd, and no organization link without one", async () => {
    open();

    expect(await rowOf("Grace")).toHaveTextContent(LONG_EMAIL);
    expect(await rowOf("Joan")).toHaveTextContent("not-an-address");
    expect(within(await rowOf("Grace")).getAllByRole("link")).toHaveLength(1);
  });

  it.each([
    ["Name", ["Ada", "Grace", "Joan"]],
    ["Organization", ["Grace", "Ada", "Joan"]],
    ["Job title", ["Grace", "Joan", "Ada"]],
    ["Email", ["Ada", "Grace", "Joan"]],
    // The order a lead goes through, not the alphabet.
    ["Status", ["Grace", "Joan", "Ada"]],
  ])("sorts by %s", async (heading, expected) => {
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: heading }));

    expect(rowNames()).toEqual(expected);
  });

  it("searches by the status as it is shown", async () => {
    const { user } = open();

    await user.type(await screen.findByRole("searchbox", { name: "Search contacts" }), "Customer");

    expect(rowNames()).toEqual(["Ada"]);
  });

  it("says when there are none, and offers to add one", async () => {
    const { user } = open({ "GET /contacts": [] });

    expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add contact" }));

    expect(screen.getByRole("dialog", { name: "Add contact" })).toBeInTheDocument();
  });

  it("edits the contact of a row", async () => {
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Edit Joan" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit contact" }));

    expect(dialog.getByLabelText("Name")).toHaveValue("Joan");
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before deleting, and says what happens to the linked records", async () => {
    const { user, sent } = open();

    await user.click(await screen.findByRole("button", { name: "Delete Ada" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Ada?" }));
    expect(await dialog.findByText("This also deletes 2 activities.")).toBeInTheDocument();
    expect(dialog.getByText("1 deal stays, with no main contact.")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent).toContainEqual({ method: "DELETE", path: "/contacts/1", body: undefined });
  });
});
