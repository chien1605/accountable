import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Avatar } from "./Avatar";

function avatar(name: string, props: { size?: number; square?: boolean } = {}): HTMLElement {
  const { container } = render(<Avatar name={name} {...props} />);
  return container.querySelector("span")!;
}

describe("Avatar", () => {
  it.each([
    ["Maria Lopez", "ML"],
    ["acme", "A"],
    ["Anna Maria de Souza", "AM"],
    ["Smith and Jones", "SJ"],
    ["  Ben   Okafor ", "BO"],
  ])("gives %s the initials %s", (name, initials) => {
    expect(avatar(name)).toHaveTextContent(initials);
  });

  it("always gives a name the same colour", () => {
    const first = avatar("Maria Lopez");
    const again = avatar("Maria Lopez", { size: 40, square: true });

    expect(again.style.background).toBe(first.style.background);
    expect(again.style.color).toBe(first.style.color);
  });

  it("is a circle for a person and a rounded square for an organization", () => {
    expect(avatar("Maria Lopez", { size: 40 }).style.borderRadius).toBe("50%");

    const organization = avatar("Acme", { size: 40, square: true });

    expect(organization).toHaveStyle({ width: "40px", height: "40px" });
    expect(parseFloat(organization.style.borderRadius)).toBeGreaterThan(0);
    expect(parseFloat(organization.style.borderRadius)).toBeLessThan(20);
  });
});
