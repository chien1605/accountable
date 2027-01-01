import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Figure } from "./Figure";

describe("Figure", () => {
  it.each([
    [0, "$0"],
    [12500, "$12,500"],
    [1234.6, "$1,235"],
  ])("writes %d as %s", (value, text) => {
    const { container } = render(<Figure value={value} />);

    expect(container.textContent).toBe(text);
  });
});
