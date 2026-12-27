import { Draggable, Droppable } from "@hello-pangea/dnd";
import { Plus } from "lucide-react";
import type { Deal } from "../api/types";
import { totals } from "../lib/board";
import { money } from "../lib/format";
import { STAGE_COLOURS, type Stage } from "../lib/stages";
import { DealCard } from "./DealCard";

type Props = { stage: Stage; deals: Deal[]; onAdd: () => void };

export function Column({ stage, deals, onAdd }: Props) {
  const { count, value, expected } = totals(deals);
  const { fill } = STAGE_COLOURS[stage];

  return (
    <section className="column" aria-label={stage}>
      <header className="column-head">
        <div className="column-title">
          <span className="dot" style={{ background: fill }} />
          <h2>{stage}</h2>
          <span className="count">{count}</span>
          <button type="button" className="add-card push" aria-label={`Add deal to ${stage}`} onClick={onAdd}>
            <Plus size={15} aria-hidden="true" />
          </button>
        </div>
        <strong className="column-value num">{money(value)}</strong>
        <small className="column-expected">{money(expected)} expected</small>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${value ? (expected / value) * 100 : 0}%`, background: fill }} />
        </div>
      </header>
      {/* The list fills the column, so a card can be dropped below the last one. */}
      <Droppable droppableId={stage}>
        {(drop, over) => (
          <ul
            className={over.isDraggingOver ? "cards target" : "cards"}
            ref={drop.innerRef}
            {...drop.droppableProps}
          >
            {deals.map((deal, index) => (
              <Draggable key={deal.id} draggableId={String(deal.id)} index={index}>
                {(drag, snapshot) => (
                  <li
                    className={snapshot.isDragging ? "dragging" : undefined}
                    ref={drag.innerRef}
                    {...drag.draggableProps}
                    {...drag.dragHandleProps}
                  >
                    <DealCard deal={deal} />
                  </li>
                )}
              </Draggable>
            ))}
            {drop.placeholder}
          </ul>
        )}
      </Droppable>
    </section>
  );
}
