import { screen, waitFor } from "@testing-library/react";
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

function open(props: { deal?: Deal; defaults?: Partial<DealInput> } = { deal: DEAL }) {
  const sent = fakeServer({ "GET /organizations": [{ id: 1, name: "Acme" }], "GET /contacts": [] });
  renderInApp(<DealForm {...props} onClose={() => {}} />);
  const user = userEvent.setup();
  return {
    user,
    sent,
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
});
