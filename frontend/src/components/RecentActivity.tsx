import { Link } from "react-router";
import type { RecentEntry } from "../api/types";
import { formatDate } from "../lib/format";
import { ActivityIcon } from "./ActivityIcon";
import { recordPage } from "./FollowUps";

export function RecentActivity({ entries }: { entries: RecentEntry[] }) {
  return (
    <section className="panel span-5" aria-label="Recent activity">
      <div className="panel-head">
        <h2>Recent activity</h2>
      </div>
      {entries.length === 0 ? (
        <p className="empty">Nothing has happened yet.</p>
      ) : (
        <ul className="events threaded">
          {entries.map((entry) => (
            <li className="event" key={`${entry.kind}-${entry.id}`}>
              <ActivityIcon entry={entry} />
              <div className="event-body">
                <b className="clamp">
                  {entry.kind === "stage"
                    ? `Moved from ${entry.from_stage} to ${entry.to_stage}`
                    : entry.description}
                </b>
                <Link className="event-about" to={recordPage(entry)}>
                  {entry.about}
                </Link>
              </div>
              <time>{formatDate(entry.kind === "stage" ? entry.changed_at : entry.happened_at)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
