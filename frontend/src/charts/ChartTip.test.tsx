import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChartTip } from "./ChartTip";

const JUNE = [{ payload: { month: "2026-06", revenue: 900, count: 4 } }];
const format = () => "4 won";

describe("ChartTip", () => {
  it("names the month before its figure", () => {
    render(<ChartTip active payload={JUNE} format={format} />);

    expect(screen.getByText("Jun: 4 won")).toBeInTheDocument();
  });

  it("shows nothing when the pointer is away or on no month", () => {
    const { container, rerender } = render(<ChartTip active={false} payload={JUNE} format={format} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<ChartTip active payload={[]} format={format} />);
    expect(container).toBeEmptyDOMElement();

    rerender(<ChartTip active format={format} />);
    expect(container).toBeEmptyDOMElement();
  });
});
