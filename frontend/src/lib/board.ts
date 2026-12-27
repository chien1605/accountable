// Moves and totals on the pipeline board, worked out here so they show at once.
import type { Deal } from "../api/types";
import { isLate, isOpen, USUAL_PROBABILITY, type Stage } from "./stages";

export type Move = { id: number; stage: Stage; position: number };

/** The cards of one column, top to bottom. */
export function columnOf(deals: Deal[], stage: Stage): Deal[] {
  return deals
    .filter((deal) => deal.stage === stage)
    .sort((a, b) => a.position - b.position || a.id - b.id);
}

/** The deals as the server will have them after this move. */
export function moveDeal(deals: Deal[], move: Move, today: string): Deal[] {
  const card = deals.find((deal) => deal.id === move.id);
  if (!card) return deals;

  const changesStage = card.stage !== move.stage;
  const closeDate = changesStage && !isOpen(move.stage) ? today : card.close_date;
  const moved: Deal = {
    ...card,
    stage: move.stage,
    probability: changesStage ? USUAL_PROBABILITY[move.stage] : card.probability,
    close_date: closeDate,
    late: isLate(move.stage, closeDate, today),
  };

  const column = columnOf(deals, move.stage).filter((deal) => deal.id !== card.id);
  column.splice(move.position, 0, moved);
  const positions = new Map(column.map((deal, position) => [deal.id, position]));

  return deals.map((deal) => {
    const position = positions.get(deal.id);
    if (position === undefined) return deal;
    return { ...(deal.id === card.id ? moved : deal), position };
  });
}

export function totals(deals: Deal[]) {
  return {
    count: deals.length,
    value: deals.reduce((sum, deal) => sum + deal.value, 0),
    expected: deals.reduce((sum, deal) => sum + deal.value * deal.probability, 0) / 100,
  };
}

/** For the top of the board: the deals still open. */
export function openTotals(deals: Deal[]) {
  return totals(deals.filter((deal) => isOpen(deal.stage)));
}
