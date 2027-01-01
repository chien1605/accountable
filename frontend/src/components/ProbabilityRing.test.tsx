import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProbabilityRing } from "./ProbabilityRing";

/** How much of the ring is coloured, from 0 to 1. */
function filled(value: number): number {
  const { container } = render(<ProbabilityRing value={value} colour="#118ab2" />);
  const arc = container.querySelector("circle[stroke='#118ab2']");
  if (!arc) return 0;
  const length = parseFloat(arc.getAttribute("stroke-dasharray")!);
  return length / (2 * Math.PI * Number(arc.getAttribute("r")));
}

describe("ProbabilityRing", () => {
  it.each([0, 10, 50, 75, 100])("fills %d%% of the ring", (value) => {
    expect(filled(value)).toBeCloseTo(value / 100);
  });
});
