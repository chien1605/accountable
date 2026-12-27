import { Bar, BarChart, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthWon } from "../api/types";
import { monthName, plural } from "../lib/format";
import { ChartTip } from "./ChartTip";

export function DealsBars({ months }: { months: MonthWon[] }) {
  // This month stands out from the eleven before it.
  const data = months.map((month, i) => ({
    ...month,
    fill: i === months.length - 1 ? "#0c6a8a" : "#a9d5e3",
  }));
  return (
    <BarChart
      className="chart bars"
      responsive
      data={data}
      margin={{ top: 24, right: 0, bottom: 0, left: 0 }}
      title="Deals won per month"
    >
      <XAxis dataKey="month" tickFormatter={monthName} tickLine={false} axisLine={false} interval={0} />
      <YAxis hide domain={[0, "dataMax"]} />
      <Tooltip
        cursor={{ fill: "#f0f4f5" }}
        content={<ChartTip format={(month) => `${plural(month.count, "deal")} won`} />}
      />
      <Bar dataKey="count" radius={[7, 7, 0, 0]} maxBarSize={28}>
        <LabelList
          dataKey="count"
          position="top"
          className="chart-figure"
          fill="#073b4c"
          formatter={(count) => count || ""}
        />
      </Bar>
    </BarChart>
  );
}
