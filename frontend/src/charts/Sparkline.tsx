import { Line, LineChart, YAxis } from "recharts";

/** The shape of the last twelve months, beside a figure. */
export function Sparkline({ values }: { values: number[] }) {
  return (
    <div className="spark" aria-hidden="true">
      <LineChart
        responsive
        style={{ width: "100%", height: "100%" }}
        data={values.map((value) => ({ value }))}
        margin={{ top: 5, right: 5, bottom: 5, left: 5 }}
        accessibilityLayer={false}
      >
        <YAxis hide domain={["dataMin", "dataMax"]} />
        <Line
          type="monotone"
          dataKey="value"
          stroke="var(--sea-green-mid)"
          strokeWidth={2.5}
          dot={({ key, index, cx, cy }) =>
            index === values.length - 1 ? (
              <circle key={key} cx={cx} cy={cy} r={3.5} fill="var(--sea-green-mid)" />
            ) : (
              <g key={key} />
            )
          }
        />
      </LineChart>
    </div>
  );
}
