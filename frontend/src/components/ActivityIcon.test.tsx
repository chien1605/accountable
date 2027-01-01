import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { TimelineEntry } from "../api/types";
import { ActivityIcon } from "./ActivityIcon";

const CHANGE: TimelineEntry = {
  kind: "stage",
  id: 1,
  deal_id: 4,
  deal_name: "Pumps",
  from_stage: "New",
  to_stage: "Qualified",
  changed_at: "2026-06-09T12:00:00",
};

function logged(type: "note" | "call" | "email"): TimelineEntry {
  return {
    kind: "activity",
    id: 1,
    type,
    contact_id: 8,
    deal_id: null,
    deal_name: null,
    description: "Hello",
    happened_at: "2026-06-09T12:00:00",
    follow_up_date: null,
    done: false,
    overdue: false,
  };
}

const drawing = (entry: TimelineEntry) => render(<ActivityIcon entry={entry} />).container.innerHTML;

describe("ActivityIcon", () => {
  it("marks each kind of entry differently", () => {
    const marks = [CHANGE, logged("note"), logged("call"), logged("email")].map(drawing);

    expect(new Set(marks).size).toBe(4);
  });
});
