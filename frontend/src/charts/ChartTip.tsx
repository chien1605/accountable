import type { MonthWon } from "../api/types";
import { monthName } from "../lib/format";

type Props = {
  active?: boolean;
  payload?: readonly { payload?: MonthWon }[];
  format: (month: MonthWon) => string;
};

/** The box that follows the pointer over a chart by month. */
export function ChartTip({ active, payload, format }: Props) {
  const month = payload?.[0]?.payload;
  if (!active || !month) return null;
  return (
    <div className="chart-tip">
      {monthName(month.month)} {month.month.slice(0, 4)}
      <strong className="num">{format(month)}</strong>
    </div>
  );
}
