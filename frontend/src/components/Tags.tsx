import { Clock } from "lucide-react";
import type { Status } from "../api/types";
import { STAGE_COLOURS, type Stage } from "../lib/stages";

export const STATUS_NAMES: Record<Status, string> = {
  lead: "Lead",
  qualified: "Qualified",
  customer: "Customer",
};

/** A stage is always named, so that colour is never the only signal. */
export function StageTag({ stage }: { stage: Stage }) {
  return (
    <span className="tag">
      <span className="dot" style={{ background: STAGE_COLOURS[stage].fill }} />
      {stage}
    </span>
  );
}

export function StatusChip({ status }: { status: Status }) {
  return <span className={`chip ${status === "customer" ? "good" : ""}`}>{STATUS_NAMES[status]}</span>;
}

export function LateChip({ label = "Late" }: { label?: string }) {
  return (
    <span className="chip alert">
      <Clock size={12} aria-hidden="true" />
      {label}
    </span>
  );
}
