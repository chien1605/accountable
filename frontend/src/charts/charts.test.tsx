// The Recharts charts. Each is drawn for real, at a size jsdom is told to report.
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { MonthWon, StageFigures } from "../api/types";
import { DealsBars } from "./DealsBars";
import { RevenueLine } from "./RevenueLine";
import { Sparkline } from "./Sparkline";
import { StageDonut } from "./StageDonut";

const WIDTH = 600;
const HEIGHT = 300;

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  // Reduced motion, so that figures and dots are there without waiting for an animation.
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
  vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(HEIGHT);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const MONTH_NAMES = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const ISO_MONTHS = [
  "2025-07",
  "2025-08",
  "2025-09",
  "2025-10",
  "2025-11",
  "2025-12",
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
];

/** A year up to June 2026, empty but for the months given. */
function year(won: Record<string, { revenue: number; count: number }> = {}): MonthWon[] {
  return ISO_MONTHS.map((month) => ({ month, ...(won[month] ?? { revenue: 0, count: 0 }) }));
}

const WON = year({
  "2025-08": { revenue: 12000, count: 2 },
  "2026-01": { revenue: 5000, count: 1 },
  "2026-06": { revenue: 67300, count: 3 },
});

/** The words and figures written on a chart, left to right. */
function written(chart: Element): string[] {
  return [...chart.querySelectorAll("text")].map((text) => text.textContent ?? "");
}

/** Moves the pointer over the column of a month. jsdom puts the chart at the top left. */
function pointAt(chart: Element, month: string) {
  const tick = [...chart.querySelectorAll("text")].find((text) => text.textContent === month)!;
  fireEvent.mouseMove(chart.closest(".recharts-wrapper")!, {
    clientX: Number(tick.getAttribute("x")),
    clientY: HEIGHT / 2,
  });
}

const chartCalled = (title: string) => screen.getByTitle(title).closest("svg")!;

describe("RevenueLine", () => {
  it("names the twelve months, oldest first", () => {
    render(<RevenueLine months={WON} />);

    const names = written(chartCalled("Revenue won per month")).filter((text) => MONTH_NAMES.includes(text));

    expect(names).toEqual(MONTH_NAMES);
  });

  it("writes this month's revenue, shortened, above its point", () => {
    render(<RevenueLine months={WON} />);

    const texts = written(chartCalled("Revenue won per month"));

    expect(texts).toContain("$67.3k");
    expect(texts).not.toContain("$12k");
  });

  it("gives a month's full revenue when pointed at", async () => {
    render(<RevenueLine months={WON} />);
    expect(screen.queryByText(/: \$/)).not.toBeInTheDocument();

    pointAt(chartCalled("Revenue won per month"), "Aug");

    expect(await screen.findByText("Aug: $12,000")).toBeInTheDocument();
  });

  it("has a scale up to $1k when nothing has been won", () => {
    render(<RevenueLine months={year()} />);

    const texts = written(chartCalled("Revenue won per month"));

    expect(texts).toContain("$1k");
    expect(texts).toContain("$0");
    expect(texts).not.toContain("$4");
  });
});

describe("DealsBars", () => {
  it("writes the number of deals above each month that won any", () => {
    render(<DealsBars months={WON} />);

    const texts = written(chartCalled("Deals won per month"));

    expect(texts.filter((text) => MONTH_NAMES.includes(text))).toEqual(MONTH_NAMES);
    // No zeros over the empty months.
    expect(texts.filter((text) => !MONTH_NAMES.includes(text))).toEqual(["2", "1", "3"]);
  });

  it("gives a month's number of deals when pointed at", async () => {
    render(<DealsBars months={WON} />);

    pointAt(chartCalled("Deals won per month"), "Aug");

    expect(await screen.findByText("Aug: 2 won")).toBeInTheDocument();
  });

  it("colours this month's bar apart from the earlier ones", () => {
    render(<DealsBars months={WON} />);

    const chart = chartCalled("Deals won per month");
    const fills = [...chart.querySelectorAll("path[fill^='var(']")].map((bar) => bar.getAttribute("fill"));

    expect(fills).toHaveLength(3);
    expect(fills[1]).toBe(fills[0]);
    expect(fills[2]).not.toBe(fills[0]);
  });

  it("draws a year with nothing won, without figures", () => {
    render(<DealsBars months={year()} />);

    expect(written(chartCalled("Deals won per month"))).toEqual(MONTH_NAMES);
  });
});

describe("Sparkline", () => {
  function latestPoint(values: number[]) {
    const { container } = render(<Sparkline values={values} />);
    const dots = container.querySelectorAll("circle");
    expect(dots).toHaveLength(1);
    return { x: Number(dots[0].getAttribute("cx")), y: Number(dots[0].getAttribute("cy")) };
  }

  it("marks the latest value at the right-hand end, at the top when it is the best", () => {
    const { x, y } = latestPoint([0, 500, 2000]);

    expect(x).toBeGreaterThan(WIDTH * 0.9);
    expect(y).toBeLessThan(HEIGHT * 0.1);
  });

  it("puts the mark at the bottom when the latest value is the lowest", () => {
    const { y } = latestPoint([2000, 500, 0]);

    expect(y).toBeGreaterThan(HEIGHT * 0.9);
  });
});

const STAGES: StageFigures[] = [
  { stage: "New", count: 2, value: 10000, expected: 1000 },
  { stage: "Qualified", count: 0, value: 0, expected: 0 },
  { stage: "Proposal", count: 1, value: 30000, expected: 15000 },
  { stage: "Negotiation", count: 0, value: 0, expected: 0 },
];

describe("StageDonut", () => {
  const slices = () => [...chartCalled("Open pipeline by stage").querySelectorAll("path[fill^='var(']")];

  it("has a slice in its stage's colour for each stage with value", () => {
    render(<StageDonut stages={STAGES} total={40000} />);

    // New and Proposal, in the brand colours of the spec.
    const fills = slices().map((slice) => slice.getAttribute("fill"));
    expect(fills).toEqual(["var(--sea-green)", "var(--coral)"]);
    expect(screen.getByText("Open")).toBeInTheDocument();
    expect(screen.getByText("$40k")).toBeInTheDocument();
  });

  it("names a slice's stage and value when pointed at", async () => {
    render(<StageDonut stages={STAGES} total={40000} />);
    expect(screen.queryByText("Proposal: $30,000")).not.toBeInTheDocument();

    await userEvent.hover(slices()[1]);

    expect(await screen.findByText("Proposal: $30,000")).toBeInTheDocument();
  });

  it("draws no chart when nothing is open", () => {
    const nothing = STAGES.map((stage) => ({ ...stage, count: 0, value: 0, expected: 0 }));

    render(<StageDonut stages={nothing} total={0} />);

    expect(screen.queryByTitle("Open pipeline by stage")).not.toBeInTheDocument();
    expect(screen.getByText("$0")).toBeInTheDocument();
  });
});
