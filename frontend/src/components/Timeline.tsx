import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useMarkDone, useTimeline } from "../api/queries";
import type { ActivityEntry } from "../api/types";
import { formatDate, formatDateTime } from "../lib/format";
import { ActivityForm, ACTIVITY_NAMES } from "./ActivityForm";
import { ActivityIcon } from "./ActivityIcon";
import { ConfirmDelete } from "./ConfirmDelete";
import { FollowUpChip } from "./FollowUpChip";
import { Loaded } from "./PageState";

type Props = { resource: "contacts" | "deals"; id: number };

/** Everything that has happened with a contact or a deal, newest first. */
export function Timeline({ resource, id }: Props) {
  const timeline = useTimeline(resource, id);
  const markDone = useMarkDone();
  const [editing, setEditing] = useState<ActivityEntry | "new" | null>(null);
  const [deleting, setDeleting] = useState<ActivityEntry | null>(null);
  // A contact's timeline mixes in their deals, so those entries name the deal.
  const label = (dealId: number | null, name: string | null) =>
    resource === "contacts" &&
    dealId && (
      <Link className="link" to={`/deals/${dealId}`}>
        {name}
      </Link>
    );

  return (
    <section className="panel" aria-label="Timeline">
      <div className="toolbar">
        <h2>Timeline</h2>
        <button type="button" className="button primary push" onClick={() => setEditing("new")}>
          <Plus size={16} aria-hidden="true" />
          Log activity
        </button>
      </div>
      {markDone.error && (
        <p className="error" role="alert">
          {markDone.error.message}
        </p>
      )}
      <Loaded query={timeline}>
        {(entries) =>
          entries.length === 0 ? (
            <p className="empty">Nothing has happened yet.</p>
          ) : (
            <ul className="events">
              {entries.map((entry) =>
                entry.kind === "stage" ? (
                  <li className="event" key={`stage-${entry.id}`}>
                    <ActivityIcon entry={entry} />
                    <div className="event-body">
                      <b>
                        Moved from {entry.from_stage} to {entry.to_stage}
                      </b>
                      <div className="event-meta">
                        <span>{formatDate(entry.changed_at)}</span>
                        {label(entry.deal_id, entry.deal_name)}
                      </div>
                    </div>
                  </li>
                ) : (
                  <li className="event" key={`activity-${entry.id}`}>
                    <ActivityIcon entry={entry} />
                    <div className="event-body">
                      <b>{entry.description}</b>
                      <div className="event-meta">
                        <span>
                          {ACTIVITY_NAMES[entry.type]}, {formatDateTime(entry.happened_at)}
                        </span>
                        {label(entry.deal_id, entry.deal_name)}
                        {entry.follow_up_date && (
                          <FollowUpChip
                            date={entry.follow_up_date}
                            done={entry.done}
                            overdue={entry.overdue}
                          />
                        )}
                      </div>
                    </div>
                    <div className="event-actions">
                      {entry.follow_up_date && !entry.done && (
                        <button
                          type="button"
                          className="button"
                          aria-label={`Mark done: ${entry.description}`}
                          disabled={markDone.isPending}
                          onClick={() => markDone.mutate(entry)}
                        >
                          <Check size={14} aria-hidden="true" />
                          Done
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Edit ${entry.description}`}
                        onClick={() => setEditing(entry)}
                      >
                        <Pencil size={15} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-button remove"
                        aria-label={`Delete ${entry.description}`}
                        onClick={() => setDeleting(entry)}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ),
              )}
            </ul>
          )
        }
      </Loaded>
      {editing && (
        <ActivityForm
          activity={editing === "new" ? undefined : editing}
          link={resource === "contacts" ? { contact_id: id } : { deal_id: id }}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          resource="activities"
          id={deleting.id}
          title="Delete this activity?"
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
