import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Website } from "./Website";

describe("Website", () => {
  it.each([
    ["acme.example", "acme.example", "https://acme.example"],
    ["http://acme.example", "acme.example", "http://acme.example"],
    ["HTTPS://acme.example", "acme.example", "HTTPS://acme.example"],
    // Anything else is treated as the name of a site, never as something to run.
    ["javascript:alert(1)", "javascript:alert(1)", "https://javascript:alert(1)"],
  ])("links %s to a web address", (url, text, address) => {
    render(<Website url={url} />);

    expect(screen.getByRole("link", { name: text })).toHaveAttribute("href", address);
  });

  it("shows nothing when there is no website", () => {
    const { container } = render(<Website url="" />);

    expect(container).toBeEmptyDOMElement();
  });
});
