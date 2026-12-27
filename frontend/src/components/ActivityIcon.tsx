import { ArrowRight, FileText, Mail, Phone } from "lucide-react";
import type { TimelineEntry } from "../api/types";

const ICONS = { stage: ArrowRight, call: Phone, email: Mail, note: FileText };

/** The round mark beside an entry: what kind it is. */
export function ActivityIcon({ entry }: { entry: TimelineEntry }) {
  const kind = entry.kind === "stage" ? "stage" : entry.type;
  const Icon = ICONS[kind];
  return (
    <span className={`event-mark ${kind}`} aria-hidden="true">
      <Icon size={15} />
    </span>
  );
}
