import { Check, FileText, Mail, Phone } from "lucide-react";
import { Link } from "react-router";
import { useMarkDone } from "../api/queries";
import type { FollowUp } from "../api/types";
import { Avatar } from "./Avatar";
import { FollowUpChip } from "./FollowUpChip";

const ICONS = { call: Phone, email: Mail, note: FileText };

/** The page of whatever an activity is about. */
export function recordPage(entry: { deal_id: number | null; contact_id?: number | null }) {
  return entry.deal_id ? `/deals/${entry.deal_id}` : `/contacts/${entry.contact_id}`;
}

export function FollowUps({ followUps }: { followUps: FollowUp[] }) {
  const markDone = useMarkDone();
  const overdue = followUps.filter((followUp) => followUp.overdue).length;

  return (
    <section className="panel span-7" aria-label="Follow-ups">
      <div className="panel-head">
        <h2>Follow-ups</h2>
        {overdue > 0 && <span className="chip alert">{overdue} overdue</span>}
      </div>
      {markDone.error && (
        <p className="error" role="alert">
          {markDone.error.message}
        </p>
      )}
      {followUps.length === 0 ? (
        <p className="empty">
          Nothing is due in the next 14 days. To add a follow-up, log an activity on a{" "}
          <Link className="link" to="/contacts">
            contact
          </Link>{" "}
          or a{" "}
          <Link className="link" to="/deals">
            deal
          </Link>
          .
        </p>
      ) : (
        <ul className="tasks">
          {followUps.map((followUp) => {
            const Icon = ICONS[followUp.type];
            return (
              <li className="task" key={followUp.id}>
                <button
                  type="button"
                  className="tick"
                  aria-label={`Mark done: ${followUp.description}`}
                  title="Mark done"
                  disabled={markDone.isPending}
                  onClick={() => markDone.mutate(followUp)}
                >
                  <Check size={14} aria-hidden="true" />
                </button>
                <span className="face">
                  <Avatar name={followUp.who} size={38} />
                  <span className="face-kind" aria-hidden="true">
                    <Icon size={10} />
                  </span>
                </span>
                <div className="task-body">
                  <b className="clamp">{followUp.description}</b>
                  <Link to={recordPage(followUp)}>
                    {[followUp.who, followUp.about].filter(Boolean).join(", ")}
                  </Link>
                </div>
                <FollowUpChip
                  date={followUp.follow_up_date!}
                  done={false}
                  overdue={followUp.overdue}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
