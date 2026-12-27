import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { Deal } from "../api/types";
import { DealCard } from "./DealCard";

const DEAL: Deal = {
  id: 1,
  name: "Pumps",
  organization_id: 1,
  organization_name: "Acme",
  contact_id: null,
  contact_name: null,
  stage: "Proposal",
  value: 12500,
  probability: 50,
  close_date: "2026-06-01",
  position: 0,
  late: false,
};

function show(deal: Deal) {
  const { container } = render(<DealCard deal={deal} />, { wrapper: MemoryRouter });
  return container.querySelector(".deal")!;
}

describe("DealCard", () => {
  it("shows the name, organization, value, probability and close date", () => {
    const card = show(DEAL);

    expect(card).toHaveTextContent("Acme");
    expect(screen.getByRole("link", { name: "Pumps" })).toHaveAttribute("href", "/deals/1");
    expect(card).toHaveTextContent("$12,500");
    expect(card).toHaveTextContent("50%");
    expect(card).toHaveTextContent("1 Jun");
    expect(card).not.toHaveTextContent("Late");
  });

  it("marks a late deal with a word as well as a colour", () => {
    const card = show({ ...DEAL, late: true });

    expect(card).toHaveTextContent("Late, 1 Jun");
    expect(card).toHaveClass("late");
  });
});
