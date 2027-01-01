import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Deal } from "../api/types";
import { STAGES, type Stage } from "../lib/stages";
import { fakeServer, renderInApp } from "../test/render";
import { Pipeline } from "./Pipeline";

function deal(id: number, name: string, changes: Partial<Deal>): Deal {
  return {
    id,
    name,
    organization_id: 1,
    organization_name: "Northfield Builders",
    contact_id: null,
    contact_name: null,
    stage: "New",
    value: 1000,
    probability: 10,
    close_date: "2026-07-01",
    position: 0,
    late: false,
    ...changes,
  };
}

const CLINIC = deal(1, "Clinic scheduling", { value: 14_000 });
const FLEET = deal(2, "Fleet tracking", { value: 6000, position: 1 });
const PAYROLL = deal(3, "Payroll", { stage: "Proposal", value: 20_000, probability: 50 });
const SIGNED = deal(4, "Signed already", { stage: "Won", value: 9000, probability: 100 });
const DROPPED = deal(5, "Dropped", { stage: "Lost", value: 5000, probability: 0 });
// Out of order, as the board sorts by position.
const DEALS = [FLEET, PAYROLL, CLINIC, SIGNED, DROPPED];

const KEYS = { space: 32, escape: 27, left: 37, up: 38, right: 39, down: 40 };

/**
 * jsdom has no layout, which the drag library needs: columns side by side, cards stacked with
 * no gaps, as the library reads a gap that is not a margin as a distance still to travel.
 */
function layOutBoard() {
  const rect = (x: number, y: number, width: number, height: number): DOMRect => {
    const box = { x, y, width, height, top: y, left: x, right: x + width, bottom: y + height };
    return { ...box, toJSON: () => box };
  };
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1280);
  vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(1000);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const stage = this.closest("section")?.getAttribute("aria-label") as Stage;
    const left = STAGES.indexOf(stage) * 200;
    if (this.tagName === "UL") return rect(left, 100, 180, 800);
    if (this.tagName !== "LI") return rect(0, 0, 0, 0);
    const row = [...this.parentElement!.children].indexOf(this);
    return rect(left, 100 + row * 100, 180, 100);
  });
}

function serve(answers: Record<string, unknown> = {}) {
  const table: Record<string, unknown> = { "GET /deals": DEALS, ...answers };
  return { table, sent: fakeServer(table) };
}

/** Holds each save until the test lets it through, and lists those under way. */
function holdSaves() {
  const server = fetch;
  const saves: { url: string; body: unknown; release: () => void }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    if (init?.method === "POST") {
      const body: unknown = JSON.parse(String(init.body));
      await new Promise<void>((release) => saves.push({ url, body, release }));
    }
    return server(url, init);
  });
  return saves;
}

async function show() {
  renderInApp(<Pipeline />);
  await screen.findByRole("region", { name: "New" });
}

const column = (stage: Stage) => within(screen.getByRole("region", { name: stage }));
const heading = (stage: Stage) => column(stage).getByRole("heading", { name: stage }).closest("header");
const names = (stage: Stage) =>
  column(stage)
    .queryAllByRole("link")
    .map((link) => link.textContent);
const card = (name: string) => screen.getByRole("link", { name }).closest("li")!;
const sum = (label: string) => screen.getByText(label).closest("div");

/** Picks a card up with the keyboard, moves it and puts it down. */
function drag(name: string, ...moves: (keyof typeof KEYS)[]) {
  const picked = card(name);
  picked.focus();
  fireEvent.keyDown(picked, { keyCode: KEYS.space });
  for (const move of moves) fireEvent.keyDown(window, { keyCode: KEYS[move] });
  // A cancelled card glides home, and jsdom does not say when an animation ends.
  if (moves.includes("escape")) fireEvent.transitionEnd(picked, { propertyName: "transform" });
  else fireEvent.keyDown(window, { keyCode: KEYS.space });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 5, 15, 12));
  layOutBoard();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Pipeline", () => {
  it("has a column for each stage, with its cards in order", async () => {
    serve();

    await show();

    expect(screen.getAllByRole("region").map((region) => region.getAttribute("aria-label"))).toEqual([
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
      "Lost",
    ]);
    expect(names("New")).toEqual(["Clinic scheduling", "Fleet tracking"]);
    expect(names("Proposal")).toEqual(["Payroll"]);
    expect(names("Qualified")).toEqual([]);
  });

  it("shows each column's count, total and expected revenue", async () => {
    serve();

    await show();

    expect(heading("New")).toHaveTextContent("New2");
    expect(heading("New")).toHaveTextContent("$20,000$2,000 expected");
    expect(heading("Qualified")).toHaveTextContent("Qualified0");
    expect(heading("Qualified")).toHaveTextContent("$0$0 expected");
  });

  it("totals only the open deals at the top", async () => {
    serve();

    await show();

    expect(sum("Open deals")).toHaveTextContent("$40,000");
    expect(sum("Expected revenue")).toHaveTextContent("$12,000");
  });

  it("says that it is loading, with no totals yet", () => {
    serve();

    renderInApp(<Pipeline />);

    expect(screen.getByText("Loading")).toBeInTheDocument();
    expect(screen.queryByText("Open deals")).not.toBeInTheDocument();
  });

  it("says when the deals cannot be loaded", async () => {
    serve({ "GET /deals": new Response(JSON.stringify({ detail: "No database" }), { status: 404 }) });

    renderInApp(<Pipeline />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No database");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("adds a deal at the stage of the column", async () => {
    serve({ "GET /organizations": [], "GET /contacts": [] });
    await show();

    await userEvent.click(screen.getByRole("button", { name: "Add deal to Proposal" }));

    const form = within(screen.getByRole("dialog", { name: "Add deal" }));
    expect(form.getByLabelText("Stage")).toHaveValue("Proposal");
    expect(form.getByLabelText("Probability %")).toHaveValue(50);

    await userEvent.click(form.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("moving a card", () => {
  it("moves it and updates the totals before the move is saved", async () => {
    const { table, sent } = serve();
    const saves = holdSaves();
    await show();

    drag("Clinic scheduling", "right", "right", "down");

    expect(names("Proposal")).toEqual(["Payroll", "Clinic scheduling"]);
    expect(names("New")).toEqual(["Fleet tracking"]);
    expect(card("Clinic scheduling")).toHaveTextContent("50%");
    expect(heading("Proposal")).toHaveTextContent("$34,000$17,000 expected");
    expect(sum("Open deals")).toHaveTextContent("$40,000");
    expect(sum("Expected revenue")).toHaveTextContent("$17,600");
    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0]).toMatchObject({
      url: "/api/deals/1/move",
      body: { stage: "Proposal", position: 1 },
    });

    // The board then shows what the server stored.
    const stored = { ...CLINIC, stage: "Proposal", probability: 50, position: 1, name: "Clinic rota" };
    table["GET /deals"] = [FLEET, PAYROLL, stored, SIGNED, DROPPED];
    saves[0].release();
    await waitFor(() => expect(names("Proposal")).toEqual(["Payroll", "Clinic rota"]));
    expect(sent.map((request) => request.method)).toEqual(["GET", "POST", "GET"]);
  });

  it("to Won gives it today's date and 100%", async () => {
    serve();
    holdSaves();
    await show();

    drag("Clinic scheduling", "right", "right", "right", "right");

    expect(names("Won")).toContain("Clinic scheduling");
    expect(card("Clinic scheduling")).toHaveTextContent("15 Jun");
    expect(card("Clinic scheduling")).toHaveTextContent("100%");
    expect(sum("Open deals")).toHaveTextContent("$26,000");
  });

  it("within a column changes only the order", async () => {
    serve();
    const saves = holdSaves();
    await show();

    drag("Clinic scheduling", "down");

    expect(names("New")).toEqual(["Fleet tracking", "Clinic scheduling"]);
    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0].body).toEqual({ stage: "New", position: 1 });
  });

  it("does nothing when the card is put back where it was, or the drag is cancelled", async () => {
    const { sent } = serve();
    await show();

    // What a screen reader is told shows that each drag took place, and has ended.
    drag("Clinic scheduling");
    expect(screen.getByText(/you have dropped the item/i)).toBeInTheDocument();
    drag("Clinic scheduling", "right", "escape");
    expect(screen.getByText(/movement cancelled/i)).toBeInTheDocument();

    expect(names("New")).toEqual(["Clinic scheduling", "Fleet tracking"]);
    expect(sent.map((request) => request.method)).toEqual(["GET"]);
  });

  it("saves one move at a time, in the order made, then reloads once", async () => {
    const { table, sent } = serve();
    const saves = holdSaves();
    await show();

    drag("Clinic scheduling", "right");
    drag("Fleet tracking", "right", "right");

    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0].url).toBe("/api/deals/1/move");
    saves[0].release();
    await waitFor(() => expect(saves).toHaveLength(2));
    expect(saves[1].url).toBe("/api/deals/2/move");
    // No reload between the two, which would put the second card back for a moment.
    expect(sent.map((request) => request.method)).toEqual(["GET", "POST"]);

    table["GET /deals"] = [];
    saves[1].release();
    await waitFor(() => expect(screen.queryByRole("link")).not.toBeInTheDocument());
    expect(sent.map((request) => request.method)).toEqual(["GET", "POST", "POST", "GET"]);
  });

  it("puts the card back and says so when it cannot be saved", async () => {
    const { table } = serve({
      "POST /deals/1/move": new Response(JSON.stringify({ detail: "The disk is full." }), { status: 500 }),
    });
    const saves = holdSaves();
    await show();
    drag("Clinic scheduling", "right", "right");
    await waitFor(() => expect(saves).toHaveLength(1));

    // The reload fails too, as when the app has stopped.
    table["GET /deals"] = new Response(null, { status: 404 });
    saves[0].release();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The move was not saved, so the card has been put back. The disk is full.",
    );
    expect(names("New")).toEqual(["Clinic scheduling", "Fleet tracking"]);
    expect(names("Proposal")).toEqual(["Payroll"]);
    expect(sum("Expected revenue")).toHaveTextContent("$12,000");

    // The next move clears the message.
    drag("Fleet tracking", "right");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
