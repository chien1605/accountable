import { Calendar, Clock } from "lucide-react";
import { Link } from "react-router";
import type { Deal } from "../api/types";
import { Avatar } from "../components/Avatar";
import { ProbabilityRing } from "../components/ProbabilityRing";
import { formatDate, money } from "../lib/format";
import { STAGE_COLOURS } from "../lib/stages";

export function DealCard({ deal }: { deal: Deal }) {
  const When = deal.late ? Clock : Calendar;
  return (
    <div className={`deal ${deal.late ? "late" : ""}`}>
      <div className="deal-organization">
        <Avatar name={deal.organization_name} size={22} square />
        <span className="cut" title={deal.organization_name}>
          {deal.organization_name}
        </span>
      </div>
      <Link className="deal-name" to={`/deals/${deal.id}`}>
        {deal.name}
      </Link>
      <strong className="deal-value num">{money(deal.value)}</strong>
      <div className="deal-foot">
        <span className="deal-when">
          <When size={13} aria-hidden="true" />
          {/* Late is said as well as coloured. */}
          {deal.late && "Late, "}
          {formatDate(deal.close_date)}
        </span>
        <span className="deal-probability">
          <ProbabilityRing value={deal.probability} colour={STAGE_COLOURS[deal.stage].fill} />
          <span className="num">{deal.probability}%</span>
        </span>
      </div>
    </div>
  );
}
