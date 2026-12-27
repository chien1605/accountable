import { Calendar } from "lucide-react";
import { Link } from "react-router";
import { useDashboard } from "../api/queries";
import type { Dashboard as Data } from "../api/types";
import { DealsBars } from "../charts/DealsBars";
import { Funnel } from "../charts/Funnel";
import { RevenueLine } from "../charts/RevenueLine";
import { StageDonut } from "../charts/StageDonut";
import { Figure } from "../components/Figure";
import { FollowUps } from "../components/FollowUps";
import { Loaded } from "../components/PageState";
import { RecentActivity } from "../components/RecentActivity";
import { StatCards } from "../components/StatCards";
import { formatLongDate, money, plural } from "../lib/format";
import { STAGE_COLOURS } from "../lib/stages";

function Page({ data }: { data: Data }) {
  const revenue = data.monthly.reduce((sum, month) => sum + month.revenue, 0);
  const count = data.monthly.reduce((sum, month) => sum + month.count, 0);

  return (
    <>
      <header className="page-head dashboard-head">
        <h1>Dashboard</h1>
        <span className="today push">
          <Calendar size={16} aria-hidden="true" />
          {formatLongDate(data.today)}
        </span>
      </header>
      <div className="dashboard">
        <StatCards data={data} />

        <section className="panel span-8" aria-label="Revenue won per month">
          <div className="panel-head">
            <h2>Revenue won per month</h2>
            <span className="muted">Last 12 months</span>
          </div>
          <p className="headline">
            <strong className="num">
              <Figure value={revenue} />
            </strong>
            <span className="muted">won in total</span>
          </p>
          <RevenueLine months={data.monthly} />
        </section>
        <section className="panel span-4" aria-label="Deals won per month">
          <div className="panel-head">
            <h2>Deals won per month</h2>
          </div>
          <p className="headline">
            <strong className="num">{count}</strong>
            <span className="muted">{count === 1 ? "deal" : "deals"} won</span>
          </p>
          <DealsBars months={data.monthly} />
        </section>

        <section className="panel span-5" aria-label="Open pipeline by stage">
          <div className="panel-head">
            <h2>Open pipeline by stage</h2>
            <span className="muted">Value and expected</span>
          </div>
          <div className="by-stage">
            <StageDonut stages={data.stages} total={data.open_value} />
            <ul>
              {data.stages.map((stage) => (
                <li key={stage.stage}>
                  <span className="dot" style={{ background: STAGE_COLOURS[stage.stage].fill }} />
                  <b>{stage.stage}</b>
                  <b className="num">{money(stage.value)}</b>
                  <small>
                    {plural(stage.count, "deal")}, {money(stage.expected)} expected
                  </small>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="panel span-7" aria-label="Sales funnel">
          <div className="panel-head">
            <h2>Sales funnel</h2>
            <span className="muted">Value that reached each stage</span>
          </div>
          {data.funnel[0]?.count ? (
            <Funnel steps={data.funnel} />
          ) : (
            <p className="empty">
              No deals yet.{" "}
              <Link className="link" to="/deals">
                Add a deal
              </Link>
            </p>
          )}
        </section>

        <FollowUps followUps={data.follow_ups} />
        <RecentActivity entries={data.recent} />
      </div>
    </>
  );
}

export function Dashboard() {
  const dashboard = useDashboard();
  return <Loaded query={dashboard}>{(data) => <Page data={data} />}</Loaded>;
}
