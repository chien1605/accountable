import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { useMoveDeal } from "../api/queries";
import { createQueryClient } from "../api/queryClient";
import type { Deal } from "../api/types";
import { fakeServer } from "../test/render";
import { columnOf, moveDeal, openTotals, totals } from "./board";
import type { Stage } from "./stages";

const TODAY = "2026-06-15";

function deal(id: number, stage: Stage, position: number, changes: Partial<Deal> = {}): Deal {
  return {
    id,
    name: `Deal ${id}`,
    organization_id: 1,
    organization_name: "Acme",
    contact_id: null,
    contact_name: null,
    stage,
    value: id * 1000,
    probability: stage === "New" ? 10 : 50,
    close_date: "2026-07-01",
    position,
    late: false,
    ...changes,
  };
}

const DEALS = [
  deal(1, "New", 0),
  deal(2, "New", 1, { close_date: "2026-06-01", late: true }),
  deal(3, "Proposal", 0),
  deal(4, "Proposal", 1),
];

const ids = (deals: Deal[], stage: Stage) => columnOf(deals, stage).map((one) => one.id);

describe("a move", () => {
  it("updates the order, the probability and both totals at once", () => {
    const moved = moveDeal(DEALS, { id: 1, stage: "Proposal", position: 1 }, TODAY);

    expect(ids(moved, "Proposal")).toEqual([3, 1, 4]);
    expect(ids(moved, "New")).toEqual([2]);
    expect(moved.find((one) => one.id === 1)?.probability).toBe(50);
    expect(totals(columnOf(moved, "Proposal"))).toEqual({ count: 3, value: 8000, expected: 4000 });
    expect(openTotals(moved).expected).toBe(4000 + 200);
  });

  it("within a column changes only the order", () => {
    const typed = DEALS.map((one) => (one.id === 3 ? { ...one, probability: 65 } : one));

    const moved = moveDeal(typed, { id: 3, stage: "Proposal", position: 1 }, TODAY);

    expect(ids(moved, "Proposal")).toEqual([4, 3]);
    expect(moved.find((one) => one.id === 3)).toMatchObject({ probability: 65, late: false });
  });

  it("to Won closes the deal today and clears the late mark", () => {
    const moved = moveDeal(DEALS, { id: 2, stage: "Won", position: 0 }, TODAY);

    expect(moved.find((one) => one.id === 2)).toMatchObject({
      probability: 100,
      close_date: TODAY,
      late: false,
    });
    expect(openTotals(moved).value).toBe(8000);
  });

  it("reopening a closed deal keeps its date, and marks it late if that has passed", () => {
    const won = [deal(5, "Won", 0, { close_date: "2026-06-01", probability: 100 })];

    const moved = moveDeal(won, { id: 5, stage: "Negotiation", position: 0 }, TODAY);

    expect(moved[0]).toMatchObject({ close_date: "2026-06-01", probability: 75, late: true });
  });

  it("of a card that is no longer there changes nothing", () => {
    expect(moveDeal(DEALS, { id: 99, stage: "Won", position: 0 }, TODAY)).toEqual(DEALS);
  });

  it("is undone when saving it fails", async () => {
    fakeServer({
      "POST /deals/1/move": new Response(JSON.stringify({ detail: "No space" }), { status: 500 }),
    });
    const client = createQueryClient();
    client.setQueryData(["deals"], DEALS);
    const { result } = renderHook(useMoveDeal, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    });

    act(() => result.current.move({ id: 1, stage: "Won", position: 0 }));
    // At once, before the server has answered.
    expect(ids(client.getQueryData(["deals"])!, "Won")).toEqual([1]);

    await waitFor(() => expect(result.current.error?.message).toBe("No space"));
    expect(client.getQueryData(["deals"])).toEqual(DEALS);
  });
});

describe("a column", () => {
  it("is in position order, then the order the deals were added", () => {
    const deals = [deal(7, "New", 1), deal(6, "New", 1), deal(8, "New", 0), deal(9, "Won", 0)];

    expect(ids(deals, "New")).toEqual([8, 6, 7]);
  });

  it("with no cards totals nothing", () => {
    expect(totals([])).toEqual({ count: 0, value: 0, expected: 0 });
  });
});
