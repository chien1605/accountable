import { ArrowDownRight, ArrowUpRight, Bell, Target, Trophy, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import type { Dashboard } from "../api/types";
import { Sparkline } from "../charts/Sparkline";
import { formatDate, monthName, plural } from "../lib/format";
import { STAGE_COLOURS } from "../lib/stages";
import { Avatar } from "./Avatar";
import { Figure } from "./Figure";

type CardProps = {
  label: string;
  icon: typeof Wallet;
  tone: string;
  value: ReactNode;
  children: ReactNode;
};

function Card({ label, icon: Icon, tone, value, children }: CardProps) {
  return (
    <section className="panel stat span-3" aria-label={label}>
      <div className="stat-head">
        <h2>{label}</h2>
        <span className={`stat-badge ${tone}`} aria-hidden="true">
          <Icon size={18} />
        </span>
      </div>
      <strong className="stat-value num">{value}</strong>
      <div className="stat-foot">{children}</div>
    </section>
  );
}

/** The change on last month. With nothing won then, there is no percentage to give. */
function Change({ now, before, month }: { now: number; before: number; month: string }) {
  if (!before) return <span>Nothing won in {month}</span>;
  const change = Math.round(((now - before) / before) * 100);
  const Arrow = change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <span>
      <span className={`chip ${change < 0 ? "alert" : "good"}`}>
        <Arrow size={13} aria-hidden="true" />
        <span className="hidden">{change < 0 ? "Down " : "Up "}</span>
        {Math.abs(change)}%
      </span>{" "}
      vs {month}
    </span>
  );
}

export function StatCards({ data }: { data: Dashboard }) {
  const overdue = data.follow_ups.filter((followUp) => followUp.overdue);
  const names = [...new Set(overdue.map((followUp) => followUp.who))];
  const share = data.open_value ? (data.expected_revenue / data.open_value) * 100 : 0;
  const lastMonth = monthName(data.monthly[data.monthly.length - 2].month);

  return (
    <>
      <Card
        label="Open pipeline"
        icon={Wallet}
        tone="green"
        value={<Figure value={data.open_value} />}
      >
        <div className="grow">
          {plural(data.open_count, "open deal")}
          <div className="split" aria-hidden="true">
            {data.stages.map((stage) => (
              <span
                key={stage.stage}
                style={{ flexGrow: stage.value, background: STAGE_COLOURS[stage.stage].fill }}
              />
            ))}
          </div>
        </div>
      </Card>
      <Card
        label="Expected revenue"
        icon={Target}
        tone="gold"
        value={<Figure value={data.expected_revenue} />}
      >
        <div className="grow">
          {data.open_value ? `${Math.round(share)}% of open value` : "No open deals"}
          <div className="split" aria-hidden="true">
            <span style={{ width: `${share}%`, background: "var(--marigold)" }} />
          </div>
        </div>
      </Card>
      <Card
        label="Won this month"
        icon={Trophy}
        tone="coral"
        value={<Figure value={data.won_this_month} />}
      >
        <Change now={data.won_this_month} before={data.won_last_month} month={lastMonth} />
        <Sparkline values={data.monthly.map((month) => month.revenue)} />
      </Card>
      <Card
        label="Overdue follow-ups"
        icon={Bell}
        tone="raspberry"
        value={<span className={overdue.length ? "alarm" : undefined}>{overdue.length}</span>}
      >
        <span>
          {overdue.length ? (
            <>
              Oldest <span className="when-wide">was </span>due{" "}
              {formatDate(overdue[0].follow_up_date!)}
            </>
          ) : (
            "Nothing overdue"
          )}
        </span>
        <span className="faces">
          {names.slice(0, 3).map((name) => (
            <Avatar key={name} name={name} size={30} />
          ))}
        </span>
      </Card>
    </>
  );
}
