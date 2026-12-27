import { DragDropContext, type DropResult } from "@hello-pangea/dnd";
import type { Deal } from "../api/types";
import { columnOf, type Move } from "../lib/board";
import { STAGES, type Stage } from "../lib/stages";
import { Column } from "./Column";

type Props = {
  deals: Deal[];
  onMove: (move: Move) => void;
  onAdd: (stage: Stage) => void;
};

export function Board({ deals, onMove, onAdd }: Props) {
  function onDragEnd({ draggableId, source, destination }: DropResult) {
    if (!destination) return;
    const same =
      destination.droppableId === source.droppableId && destination.index === source.index;
    if (same) return;
    onMove({
      id: Number(draggableId),
      stage: destination.droppableId as Stage,
      position: destination.index,
    });
  }

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="board">
        {STAGES.map((stage) => (
          <Column key={stage} stage={stage} deals={columnOf(deals, stage)} onAdd={() => onAdd(stage)} />
        ))}
      </div>
    </DragDropContext>
  );
}
