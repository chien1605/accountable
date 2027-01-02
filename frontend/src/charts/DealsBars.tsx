import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthWon } from "../api/types";
import { monthName } from "../lib/format";
import { ChartTip } from "./ChartTip";

export function DealsBars({ months }: { months: MonthWon[] }) {
  // This month stands out from the eleven before it.
  const data = months.map((month, i) => ({
    ...month,
    fill: i === months.length - 1 ? "var(--bar-now)" : "var(--bar)",
  }));
  const most = Math.max(...months.map((month) => month.count));
  return (
    <BarChart
      className="chart bars"
      responsive
      data={data}
      margin={{ top: 24, right: 6, bottom: 0, left: 6 }}
      barCategoryGap="18%"
      title="Deals won per month"
    >
      {/* A line at none and one at the best month. */}
      <CartesianGrid vertical={false} stroke="var(--grid)" />
      <XAxis
        dataKey="month"
        height={26}
        tickMargin={6}
        tick={{ fill: "var(--muted)" }}
        tickFormatter={monthName}
        tickLine={false}
        axisLine={false}
        interval={0}
      />
      <YAxis hide domain={[0, "dataMax"]} ticks={most ? [0, most] : [0]} />
      <Tooltip cursor={false} content={<ChartTip format={(month) => `${month.count} won`} />} />
      <Bar dataKey="count" radius={[7, 7, 0, 0]} maxBarSize={28}>
        <LabelList
          dataKey="count"
          position="top"
          className="chart-figure"
          // Without this the figure takes its bar's colour, and CSS cannot override it.
          fill="var(--ink)"
          formatter={(count) => count || ""}
        />
      </Bar>
    </BarChart>
  );
}
