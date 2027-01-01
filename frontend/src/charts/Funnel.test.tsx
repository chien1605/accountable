import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FunnelStep } from "../api/types";
import { Funnel } from "./Funnel";

const STEPS: FunnelStep[] = [
  { stage: "New", count: 10, value: 100000 },
  { stage: "Qualified", count: 6, value: 60000 },
  { stage: "Proposal", count: 3, value: 45000 },
  { stage: "Negotiation", count: 2, value: 15000 },
  { stage: "Won", count: 1, value: 950 },
];

afterEach(() => {
  vi.restoreAllMocks();
});

const figures = () =>
  within(screen.getByRole("list", { name: "Value that reached each stage" })).getAllByRole("listitem");

describe("Funnel", () => {
  it("gives the value and number of deals that reached each stage", () => {
    render(<Funnel steps={STEPS} />);

    const items = figures();

    expect(items).toHaveLength(5);
    expect(items[0]).toHaveTextContent(/New: \$100k\s*10 deals/);
    expect(items[1]).toHaveTextContent(/Qualified: \$60k\s*6 deals/);
    expect(items[2]).toHaveTextContent(/Proposal: \$45k\s*3 deals/);
    expect(items[3]).toHaveTextContent(/Negotiation: \$15k\s*2 deals/);
    expect(items[4]).toHaveTextContent(/Won: \$950\s*1 deal$/);
  });

  it("gives the share of value carried from each stage to the next", () => {
    render(<Funnel steps={STEPS} />);

    const shares = screen.getAllByText(/%$/).map((share) => share.textContent);

    expect(shares).toEqual(["60%", "75%", "33%", "6%"]);
  });

  it("gives no share of a stage with no value", () => {
    render(<Funnel steps={STEPS.map((step) => ({ ...step, value: 0 }))} />);

    expect(screen.queryByText(/%$/)).not.toBeInTheDocument();
    expect(figures()[0]).toHaveTextContent(/New: \$0\s*10 deals/);
  });

  it("explains a shape while the pointer is on it", () => {
    const { container } = render(<Funnel steps={STEPS} />);
    const qualified = container.querySelectorAll("path")[1];

    fireEvent.mouseMove(qualified, { clientX: 100, clientY: 200 });
    expect(screen.getByText("Qualified: $60,000, 6 deals")).toBeInTheDocument();

    fireEvent.mouseLeave(qualified);
    expect(screen.queryByText("Qualified: $60,000, 6 deals")).not.toBeInTheDocument();
  });

  it("explains a share while the pointer is on it", () => {
    render(<Funnel steps={STEPS} />);
    const share = screen.getByText("60%");

    fireEvent.mouseMove(share, { clientX: 100, clientY: 200 });
    expect(screen.getByText("60% of New value reached Qualified")).toBeInTheDocument();

    fireEvent.mouseLeave(share);
    expect(screen.queryByText("60% of New value reached Qualified")).not.toBeInTheDocument();
  });

  it("keeps the explanation inside the window, to the left of a pointer near its right edge", () => {
    vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1280);
    const { container } = render(<Funnel steps={STEPS} />);
    const won = container.querySelectorAll("path")[4];
    const tip = () => screen.getByText("Won: $950, 1 deal");

    fireEvent.mouseMove(won, { clientX: 100, clientY: 200 });
    expect(parseFloat(tip().style.left)).toBeGreaterThan(100);
    expect(tip().style.right).toBe("");

    fireEvent.mouseMove(won, { clientX: 1200, clientY: 200 });
    expect(parseFloat(tip().style.right)).toBeGreaterThan(1280 - 1200);
    expect(tip().style.left).toBe("");
  });
});
