import { Calendar, Check, Clock } from "lucide-react";
import { formatDate } from "../lib/format";

/** Overdue is said as well as coloured. */
export function FollowUpChip({ date, done, overdue }: { date: string; done: boolean; overdue: boolean }) {
  if (done) {
    return (
      <span className="chip good">
        <Check size={12} aria-hidden="true" />
        Followed up {formatDate(date)}
      </span>
    );
  }
  return (
    <span className={`chip ${overdue ? "alert" : ""}`}>
      {overdue ? <Clock size={12} aria-hidden="true" /> : <Calendar size={12} aria-hidden="true" />}
      {overdue ? "Overdue" : "Due"} {formatDate(date)}
    </span>
  );
}
