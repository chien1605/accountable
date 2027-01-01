import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal, DealInput } from "../api/types";
import { fakeServer, renderInApp } from "../test/render";
import { DealForm } from "./DealForm";

const DEAL: Deal = {
  id: 7,
  name: "Big sale",
  organization_id: 1,
  organization_name: "Acme",
  contact_id: null,
  contact_name: null,
  stage: "Proposal",
  value: 5000,
  probability: 65,
  close_date: "2027-01-15",
  position: 0,
  late: false,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
});

const CONTACTS = [
  { id: 3, name: "Bo Park", organization_id: 2 },
  { id: 4, name: "Ada Cole", organization_id: 1 },
];

function open(
  props: { deal?: Deal; defaults?: Partial<DealInput> } = { deal: DEAL },
  answers: Record<string, unknown> = {},
) {
  const sent = fakeServer({
    "GET /organizations": [
      { id: 1, name: "Acme" },
      { id: 2, name: "Globex" },
    ],
    "GET /contacts": CONTACTS,
    ...answers,
  });
  const onClose = vi.fn();
  renderInApp(<DealForm {...props} onClose={onClose} />);
  const user = userEvent.setup();
  return {
    user,
    sent,
    onClose,
    loaded: async () => {
      await screen.findByRole("option", { name: "Acme" });
      await screen.findByRole("option", { name: "Ada Cole" });
    },
    options: (label: string) =>
      within(screen.getByLabelText(label))
        .getAllByRole("option")
        .map((option) => option.textContent),
    stage: (name: string) => user.selectOptions(screen.getByLabelText("Stage"), name),
    shown: () => [
      (screen.getByLabelText("Probability %") as HTMLInputElement).value,
      (screen.getByLabelText("Close date") as HTMLInputElement).value,
    ],
  };
}

describe("DealForm", () => {
  it("fills in the probability for a stage, and the date for Won and Lost", async () => {
    const { stage, shown } = open();
    expect(shown()).toEqual(["65", "2027-01-15"]);

    await stage("Negotiation");
    expect(shown()).toEqual(["75", "2027-01-15"]);
    await stage("Won");
    expect(shown()).toEqual(["100", "2026-06-15"]);
    await stage("Lost");
    expect(shown()).toEqual(["0", "2026-06-15"]);
    // Picking an open stage after that puts the saved date back.
    await stage("New");
    expect(shown()).toEqual(["10", "2027-01-15"]);
  });

  it("restores the saved values when the saved stage is picked again", async () => {
    const { stage, shown } = open();

    await stage("Won");
    await stage("Proposal");

    expect(shown()).toEqual(["65", "2027-01-15"]);
  });

  it("keeps the date of a won deal that is reopened", async () => {
    const { stage, shown } = open({
      deal: { ...DEAL, stage: "Won", probability: 100, close_date: "2026-02-01" },
    });

    await stage("Proposal");

    expect(shown()).toEqual(["50", "2026-02-01"]);
  });

  it("starts a new deal 30 days out, at the stage it was asked for", async () => {
    const { stage, shown } = open({ defaults: { stage: "Won" } });
    expect(shown()).toEqual(["100", "2026-06-15"]);

    await stage("Qualified");

    expect(shown()).toEqual(["25", "2026-07-15"]);
  });

  it("sends what it shows, including a typed value", async () => {
    const { user, sent, stage } = open();
    await screen.findByRole("option", { name: "Acme" });

    await stage("Negotiation");
    await user.clear(screen.getByLabelText("Probability %"));
    await user.type(screen.getByLabelText("Probability %"), "80");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent.some((request) => request.method === "PUT")).toBe(true));
    expect(sent.find((request) => request.method === "PUT")).toEqual({
      method: "PUT",
      path: "/deals/7",
      body: {
        name: "Big sale",
        organization_id: 1,
        contact_id: null,
        stage: "Negotiation",
        value: 5000,
        probability: 80,
        close_date: "2027-01-15",
      },
    });
  });

  it("starts a new deal at New, closing in 30 days", () => {
    const { shown } = open({});

    expect(screen.getByRole("dialog", { name: "Add deal" })).toBeInTheDocument();
    expect(screen.getByLabelText("Stage")).toHaveValue("New");
    expect(shown()).toEqual(["10", "2026-07-15"]);
    expect(screen.getByLabelText("Value in dollars")).toHaveValue(null);
  });

  it("is filled in with the record it was added from", async () => {
    const { loaded } = open({ defaults: { organization_id: 1, contact_id: 4 } });

    await loaded();

    expect(screen.getByLabelText("Organization")).toHaveValue("1");
    expect(screen.getByLabelText("Main contact")).toHaveValue("4");
  });

  it("lists the contacts at the deal's organization first", async () => {
    const { user, loaded, options } = open({});
    await loaded();
    expect(options("Main contact")).toEqual(["None", "Bo Park", "Ada Cole"]);

    await user.selectOptions(screen.getByLabelText("Organization"), "Acme");

    expect(options("Main contact")).toEqual(["None", "Ada Cole", "Bo Park"]);
    const theirs = screen.getByRole("group", { name: "At this organization" });
    expect(within(theirs).getAllByRole("option")).toHaveLength(1);
    expect(screen.getByRole("group", { name: "Others" })).toHaveTextContent("Bo Park");
  });

  it("adds a deal with what was typed, and closes", async () => {
    const { user, sent, onClose, loaded } = open({});
    await loaded();

    await user.type(screen.getByLabelText("Name"), "Fire doors");
    await user.selectOptions(screen.getByLabelText("Organization"), "Acme");
    // Any contact can be the main contact, not only the organization's.
    await user.selectOptions(screen.getByLabelText("Main contact"), "Bo Park");
    await user.type(screen.getByLabelText("Value in dollars"), "4000");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent.find((request) => request.method === "POST")).toEqual({
      method: "POST",
      path: "/deals",
      body: {
        name: "Fire doors",
        organization_id: 1,
        contact_id: 3,
        stage: "New",
        value: 4000,
        probability: 10,
        close_date: "2026-07-15",
      },
    });
  });

  it("sends no contact once it is set back to None", async () => {
    const { user, sent, onClose, loaded } = open({ deal: { ...DEAL, contact_id: 4 } });
    await loaded();

    await user.selectOptions(screen.getByLabelText("Main contact"), "None");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(sent.find((request) => request.method === "PUT")?.body).toMatchObject({ contact_id: null });
  });

  it("needs a name, an organization and a value", async () => {
    const { user, sent, loaded } = open({});
    await loaded();

    await user.click(screen.getByRole("button", { name: "Save" }));

    for (const label of ["Name", "Organization", "Value in dollars"]) {
      expect(screen.getByLabelText(label)).toBeInvalid();
    }
    expect(sent.map((request) => request.method)).toEqual(["GET", "GET"]);
  });

  it("drops a probability set by hand at the next change of stage", async () => {
    const { user, stage, shown } = open();

    await user.clear(screen.getByLabelText("Probability %"));
    await user.type(screen.getByLabelText("Probability %"), "80");
    await stage("Negotiation");

    expect(shown()).toEqual(["75", "2027-01-15"]);
  });

  it("keeps a close date typed by hand when the stage changes", async () => {
    const { stage, shown } = open();
    const typeDate = (value: string) =>
      fireEvent.change(screen.getByLabelText("Close date"), { target: { value } });

    typeDate("2027-03-01");
    await stage("Negotiation");
    expect(shown()).toEqual(["75", "2027-03-01"]);

    // Today's date, put there by Won, can be typed over, and what was typed stays.
    await stage("Won");
    typeDate("2026-06-01");
    await stage("New");
    expect(shown()).toEqual(["10", "2026-06-01"]);
  });

  it("stays open with what was typed when saving fails", async () => {
    const refused = new Response(JSON.stringify({ detail: "The value is too large" }), { status: 422 });
    const { user, onClose } = open({ deal: DEAL }, { "PUT /deals/7": refused });

    await user.type(screen.getByLabelText("Name"), " again");
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The value is too large");
    expect(screen.getByLabelText("Name")).toHaveValue("Big sale again");
    expect(onClose).not.toHaveBeenCalled();
  });

  it.each(["/organizations", "/contacts"])("says when %s cannot be loaded", async (path) => {
    const gone = new Response(JSON.stringify({ detail: "Nothing there" }), { status: 404 });
    open({}, { [`GET ${path}`]: gone });

    expect(await screen.findByRole("alert")).toHaveTextContent("Nothing there");
  });
});
