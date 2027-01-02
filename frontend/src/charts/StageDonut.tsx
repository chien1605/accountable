import { Pie, PieChart, Tooltip } from "recharts";
import type { StageFigures } from "../api/types";
import { money, shortMoney } from "../lib/format";
import { STAGE_COLOURS } from "../lib/stages";

type TipProps = { active?: boolean; payload?: readonly { payload?: StageFigures }[] };

function StageTip({ active, payload }: TipProps) {
  const stage = payload?.[0]?.payload;
  if (!active || !stage) return null;
  return (
    <div className="chart-tip">
      {stage.stage}: {money(stage.value)}
    </div>
  );
}

/** Each open stage's share of the open value. The list beside it has the figures. */
export function StageDonut({ stages, total }: { stages: StageFigures[]; total: number }) {
  const data = stages
    .filter((stage) => stage.value > 0)
    .map((stage) => ({ ...stage, fill: STAGE_COLOURS[stage.stage].fill }));

  return (
    <div className="donut">
      {data.length === 0 ? (
        <div className="donut-empty" />
      ) : (
        <PieChart
          className="chart"
          responsive
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          title="Open pipeline by stage"
        >
          <Pie
            data={data}
            dataKey="value"
            nameKey="stage"
            innerRadius="76%"
            outerRadius="100%"
            startAngle={90}
            endAngle={-270}
            stroke="var(--surface)"
            strokeWidth={3}
          />
          <Tooltip content={<StageTip />} />
        </PieChart>
      )}
      <div className="donut-middle">
        <span>Open</span>
        <strong className="num">{shortMoney(total)}</strong>
      </div>
    </div>
  );
}
