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

/** `fill` is for large shapes. */
export const STAGE_COLOURS: Record<Stage, { fill: string }> = {
  New: { fill: "var(--sea-green)" },
  Qualified: { fill: "var(--marigold)" },
  Proposal: { fill: "var(--coral)" },
  Negotiation: { fill: "var(--cerulean)" },
  Won: { fill: "var(--won)" },
  Lost: { fill: "var(--lost)" },
};

export function isOpen(stage: Stage): boolean {
  return stage !== "Won" && stage !== "Lost";
}

export function isLate(stage: Stage, closeDate: string, today: string): boolean {
  return isOpen(stage) && closeDate < today;
}
