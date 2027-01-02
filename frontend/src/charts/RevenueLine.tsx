import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import type { MonthWon } from "../api/types";
import { money, monthName, shortMoney } from "../lib/format";
import { ChartTip } from "./ChartTip";

const LINE = "var(--sea-green-mid)";

/** A dot on this month's point, with its figure above it. */
function LatestDot({ cx, cy, value }: { cx: number; cy: number; value: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={LINE} opacity={0.18} />
      <circle cx={cx} cy={cy} r={5.5} fill={LINE} stroke="var(--surface)" strokeWidth={2.5} />
      <rect x={cx - 33} y={cy - 36} width={66} height={23} rx={7} fill="var(--tip)" />
      <text x={cx} y={cy - 20} textAnchor="middle" className="chart-figure on-tip">
        {shortMoney(value)}
      </text>
    </g>
  );
}

export function RevenueLine({ months }: { months: MonthWon[] }) {
  return (
    <AreaChart
      className="chart"
      responsive
      data={months}
      margin={{ top: 38, right: 16, bottom: 0, left: 0 }}
      title="Revenue won per month"
    >
      <defs>
        <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--sea-green)" stopOpacity={0.22} />
          <stop offset="1" stopColor="var(--sea-green)" stopOpacity={0} />
        </linearGradient>
      </defs>
      <CartesianGrid vertical={false} stroke="var(--grid)" />
      {/* A band for each month, so that points sit in the middle of theirs. */}
      <XAxis
        dataKey="month"
        scale="band"
        height={26}
        tickMargin={6}
        tick={{ fill: "var(--muted)" }}
        tickFormatter={monthName}
        tickLine={false}
        axisLine={false}
        interval={0}
      />
      {/* With nothing won yet, a scale up to $1k rather than up to $4. */}
      <YAxis
        tick={{ fill: "var(--muted)" }}
        tickFormatter={shortMoney}
        tickLine={false}
        axisLine={false}
        width={50}
        domain={months.some((month) => month.revenue) ? undefined : [0, 1000]}
      />
      <Tooltip cursor={false} content={<ChartTip format={(month) => money(month.revenue)} />} />
      <Area
        type="monotone"
        dataKey="revenue"
        stroke={LINE}
        strokeWidth={3}
        fill="url(#revenue-fill)"
        // The gradient sets how faint it is. Recharts would fade it further.
        fillOpacity={1}
        activeDot={false}
        dot={({ key, index, cx, cy, payload }) =>
          index === months.length - 1 ? (
            <LatestDot key={key} cx={cx!} cy={cy!} value={payload.revenue} />
          ) : (
            <g key={key} />
          )
        }
      />
    </AreaChart>
  );
}
