import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal } from "../api/types";
import { App } from "../App";
import { fakeServer, renderInApp } from "../test/render";

function deal(id: number, changes: Partial<Deal>): Deal {
  return {
    id,
    name: "",
    organization_id: 1,
    organization_name: "Acme",
    contact_id: null,
    contact_name: null,
    stage: "New",
    value: 0,
    probability: 10,
    close_date: "2026-07-01",
    position: 0,
    late: false,
    ...changes,
  };
}

const PUMPS = deal(1, {
  name: "Pumps",
  stage: "Won",
  value: 12500,
  probability: 100,
  close_date: "2026-05-02",
});
const VALVES = deal(2, {
  name: "Valves",
  organization_id: 2,
  organization_name: "Birch",
  stage: "Proposal",
  value: 900,
  probability: 50,
  close_date: "2026-06-01",
  late: true,
});
const HOSES = deal(3, {
  name: "Hoses",
  organization_id: 3,
  organization_name: "Cedar",
  stage: "Qualified",
  value: 3000,
  probability: 25,
  close_date: "2027-01-16",
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

function open(answers: Record<string, unknown> = {}) {
  const sent = fakeServer({
    "GET /deals": [PUMPS, VALVES, HOSES],
    "GET /organizations": [{ id: 1, name: "Acme" }],
    "GET /contacts": [],
    "GET /deals/1/delete-impact": { deleted: { activities: 3 }, kept: {} },
    ...answers,
  });
  renderInApp(<App />, "/deals");
  return { sent, user: userEvent.setup() };
}

const rowNames = () =>
  screen
    .queryAllByRole("button", { name: /^Edit / })
    .map((button) => button.getAttribute("aria-label")!.replace("Edit ", ""));

async function rowOf(name: string) {
  return (await screen.findByRole("link", { name })).closest("tr")!;
}

describe("Deals", () => {
  it("lists each deal with organization, stage, value, probability and close date", async () => {
    open();

    const row = await rowOf("Pumps");

    expect(within(row).getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/1");
    expect(within(row).getByRole("link", { name: "Acme" })).toHaveAttribute("href", "/organizations/1");
    expect(row).toHaveTextContent("Won");
    expect(row).toHaveTextContent("$12,500");
    expect(row).toHaveTextContent("100%");
    expect(row).toHaveTextContent("2 May");
    expect(await rowOf("Hoses")).toHaveTextContent("16 Jan 2027");
  });

  it("marks only a late deal, with a word", async () => {
    open();

    expect(await rowOf("Valves")).toHaveTextContent("Late");
    expect(await rowOf("Pumps")).not.toHaveTextContent("Late");
  });

  it.each([
    ["Name", ["Hoses", "Pumps", "Valves"]],
    ["Organization", ["Pumps", "Valves", "Hoses"]],
    // The order of the pipeline, not the alphabet.
    ["Stage", ["Hoses", "Valves", "Pumps"]],
    ["Value", ["Valves", "Hoses", "Pumps"]],
    ["Probability", ["Hoses", "Valves", "Pumps"]],
    ["Close date", ["Pumps", "Valves", "Hoses"]],
  ])("sorts by %s", async (heading, expected) => {
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: heading }));

    expect(rowNames()).toEqual(expected);
  });

  it.each([
    ["cedar", "Hoses"],
    ["proposal", "Valves"],
    ["$12,500", "Pumps"],
    ["3000", "Hoses"],
    ["25%", "Hoses"],
    ["late", "Valves"],
    ["2 may", "Pumps"],
  ])("finds a deal by searching for %s", async (text, expected) => {
    const { user } = open();

    await user.type(await screen.findByRole("searchbox", { name: "Search deals" }), text);

    expect(rowNames()).toEqual([expected]);
  });

  it("says when there are none, and starts a new one at New, closing in 30 days", async () => {
    const { user } = open({ "GET /deals": [] });

    expect(await screen.findByText("No deals yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add deal" }));

    const dialog = within(screen.getByRole("dialog", { name: "Add deal" }));
    expect(dialog.getByLabelText("Stage")).toHaveValue("New");
    expect(dialog.getByLabelText("Probability %")).toHaveValue(10);
    expect(dialog.getByLabelText("Close date")).toHaveValue("2026-07-15");
  });

  it("edits the deal of a row", async () => {
    const { user } = open();

    await user.click(await screen.findByRole("button", { name: "Edit Pumps" }));
    const dialog = within(screen.getByRole("dialog", { name: "Edit deal" }));

    expect(dialog.getByLabelText("Name")).toHaveValue("Pumps");
    expect(dialog.getByLabelText("Value in dollars")).toHaveValue(12500);
    await user.click(dialog.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks before deleting the deal of a row", async () => {
    const { user, sent } = open();

    await user.click(await screen.findByRole("button", { name: "Delete Pumps" }));
    const dialog = within(screen.getByRole("dialog", { name: "Delete Pumps?" }));
    expect(await dialog.findByText("This also deletes 3 activities.")).toBeInTheDocument();
    expect(sent.map((request) => request.method)).not.toContain("DELETE");
    await user.click(dialog.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(sent).toContainEqual({ method: "DELETE", path: "/deals/1", body: undefined });
  });
});
