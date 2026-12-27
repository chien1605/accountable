// The stages as backend/rules.py has them, and their colours.
export const STAGES = ["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"] as const;
export type Stage = (typeof STAGES)[number];

export const USUAL_PROBABILITY: Record<Stage, number> = {
  New: 10,
  Qualified: 25,
  Proposal: 50,
  Negotiation: 75,
  Won: 100,
  Lost: 0,
};

/** `fill` is for large shapes, `ink` for small text. */
export const STAGE_COLOURS: Record<Stage, { fill: string; ink: string }> = {
  New: { fill: "#06d6a0", ink: "#036b50" },
  Qualified: { fill: "#ffc145", ink: "#8a5a00" },
  Proposal: { fill: "#f78c6b", ink: "#a8431f" },
  Negotiation: { fill: "#118ab2", ink: "#0c6a8a" },
  Won: { fill: "#036b50", ink: "#036b50" },
  Lost: { fill: "#9aaab1", ink: "#4f6670" },
};

export function isOpen(stage: Stage): boolean {
  return stage !== "Won" && stage !== "Lost";
}

export function isLate(stage: Stage, closeDate: string, today: string): boolean {
  return isOpen(stage) && closeDate < today;
}
