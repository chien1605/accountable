import { describe, expect, it } from "vitest";
import { isLate, isOpen, STAGES, USUAL_PROBABILITY } from "./stages";

describe("stages", () => {
  it("run from New to Lost, each with its usual probability", () => {
    expect(STAGES.map((stage) => [stage, USUAL_PROBABILITY[stage]])).toEqual([
      ["New", 10],
      ["Qualified", 25],
      ["Proposal", 50],
      ["Negotiation", 75],
      ["Won", 100],
      ["Lost", 0],
    ]);
  });

  it("are open unless Won or Lost", () => {
    expect(STAGES.filter(isOpen)).toEqual(["New", "Qualified", "Proposal", "Negotiation"]);
  });

  it("make a deal late only when it is open and its close date has passed", () => {
    const today = "2026-06-15";

    expect(isLate("Proposal", "2026-06-14", today)).toBe(true);
    expect(isLate("Proposal", today, today)).toBe(false);
    expect(isLate("Proposal", "2026-06-16", today)).toBe(false);
    expect(isLate("Won", "2026-06-14", today)).toBe(false);
    expect(isLate("Lost", "2026-06-14", today)).toBe(false);
  });
});
