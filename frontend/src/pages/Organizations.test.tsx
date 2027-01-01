import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import type { OrganizationRow } from "../api/types";
import { App } from "../App";
import { fakeServer, renderInApp } from "../test/render";

function organization(id: number, changes: Partial<OrganizationRow>): OrganizationRow {
  return {
    id,
    name: "",
    website: "",
    industry: "",
    notes: "",
    contact_count: 0,
    open_deal_count: 0,
    ...changes,
  };
}

const ACME = organization(1, {
  name: "Acme",
  website: "https://zeta.example",
  industry: "Mining",
  contact_count: 10,
  open_deal_count: 2,
});
const BIRCH = organization(2, {
  name: "Birch",
  website: "alpha.example",
  industry: "Forestry",
  contact_count: 2,
  open_deal_count: 11,
});

function open(answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /organizations": [ACME, BIRCH],
    "GET /organizations/1/delete-impact": {
      deleted: { deals: 2, activities: 1 },
      kept: { contacts: 10 },
    },
    ...answers,
  });
  renderInApp(<App />, "/organizations");
  return { sent, user: userEvent.setup() };
}

const rowNames = () =>
  screen
    .getAllByRole("button", { name: /^Edit / })
    .map((button) => button.getAttribute("aria-label")!.replace("Edit ", ""));

describe("Organizations", () => {
  it("lists each organization with its industry, website, contacts and open deals", async () => {
    open();

    const name = await screen.findByRole("link", { name: "Acme" });
    const cells = within(name.closest("tr")!).getAllByRole("cell");

    expect(name).toHaveAttribute("href", "/organizations/1");
    expect(cells[1]).toHaveTextContent("Mining");
    expect(within(cells[2]).getByRole("link", { name: "zeta.example" })).toHaveAttribute(
      "href",
      "https://zeta.example",
    );
    expect(cells[3]).toHaveTextContent("10");
    expect(cells[4]).toHaveTextContent("2");
  });

  it.each([
    ["Name", ["Acme", "Birch"]],
    ["Industry", ["Birch", "Acme"]],
    ["Website", ["Birch", "Acme"]],
    ["Contacts", ["Birch", "Acme"]],
    ["Open deals", ["Acme", "Birch"]],
  ])("sorts by %s", async (heading, expected) => {
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: heading }));

    expect(rowNames()).toEqual(expected);
  });

  it("says when there are none, and offers to add one", async () => {
    const { user } = open({ "GET /organizations": [] });

    expect(await screen.findByText("No organizations yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add organization" }));

    const dialog = screen.getByRole("dialog", { name: "Add organization" });
    expect(within(dialog).getByLabelText("Name")).toHaveValue("");
  });

  it("says when the list cannot be loaded", async () => {
    open({ "GET /organizations": new Response("", { status: 400 }) });

    expect(await screen.findByRole("alert")).toHaveTextContent("Check that the app is still running");
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("edits the organization of a row", async () => {
    const { user, sent } = open();

    await user.click(await screen.findByRole("button", { name: "Edit Birch" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit organization" }));
    expect(dialog.getByLabelText("Name")).toHaveValue("Birch");
    await user.clear(dialog.getByLabelText("Industry"));
    await user.type(dialog.getByLabelText("Industry"), "Timber");
    await user.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent).toContainEqual({
      method: "PUT",
      path: "/organizations/2",
      body: { name: "Birch", website: "alpha.example", industry: "Timber", notes: "" },
    });
  });

  it("asks before deleting, and says what goes with it", async () => {
    const { user, sent } = open();

    await user.click(await screen.findByRole("button", { name: "Delete Acme" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Acme?" }));
    expect(await dialog.findByText("This also deletes 2 deals and 1 activity.")).toBeInTheDocument();
    expect(dialog.getByText("10 contacts stay, with no organization.")).toBeInTheDocument();
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent).toContainEqual({ method: "DELETE", path: "/organizations/1", body: undefined });
  });

  it("deletes nothing when the question is cancelled", async () => {
    const { user, sent } = open();

    await user.click(await screen.findByRole("button", { name: "Delete Acme" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent.map((request) => request.method)).not.toContain("DELETE");
  });
});
