// The one chart drawn by hand: Recharts' funnel only runs from top to bottom.
import { type MouseEvent, useState } from "react";
import type { FunnelStep } from "../api/types";
import { money, plural, shortMoney } from "../lib/format";
import { STAGE_COLOURS } from "../lib/stages";

// The drawing is stretched to fit, so these are proportions and not pixels.
const WIDTH = 1000;
const HEIGHT = 100;
const GAP = 5;

type Tip = { text: string; style: { top: number; left?: number; right?: number } };

/** One stage: level for half its width, then narrowing to the height of the next. */
function shape(i: number, slot: number, from: number, to: number): string {
  const left = i * slot + GAP / 2;
  const right = (i + 1) * slot - GAP / 2;
  const bend = left + (right - left) * 0.55;
  const ease = (right - bend) / 2;
  const [top, bottom] = [HEIGHT / 2 - from, HEIGHT / 2 + from];
  const [nextTop, nextBottom] = [HEIGHT / 2 - to, HEIGHT / 2 + to];
  return [
    `M${left},${top}H${bend}`,
    `C${bend + ease},${top} ${right - ease},${nextTop} ${right},${nextTop}`,
    `V${nextBottom}`,
    `C${right - ease},${nextBottom} ${bend + ease},${bottom} ${bend},${bottom}`,
    `H${left}Z`,
  ].join("");
}

export function Funnel({ steps }: { steps: FunnelStep[] }) {
  const most = steps[0]?.value || 1;
  const half = (step: FunnelStep) => ((step.value / most) * HEIGHT) / 2;
  const slot = WIDTH / steps.length;
  const columns = { gridTemplateColumns: `repeat(${steps.length}, 1fr)` };
  const [tip, setTip] = useState<Tip | null>(null);

  /** Shows a line of text beside the pointer, to its left near the right of the window. */
  const explain = (text: string) => ({
    onMouseMove: ({ clientX, clientY }: MouseEvent) => {
      const width = document.documentElement.clientWidth;
      const side = clientX > width - 280 ? { right: width - clientX + 14 } : { left: clientX + 14 };
      setTip({ text, style: { ...side, top: clientY - 36 } });
    },
    onMouseLeave: () => setTip(null),
  });

  return (
    <div className="funnel">
      <ol className="funnel-row names" style={columns} aria-hidden="true">
        {steps.map((step) => (
          <li key={step.stage}>{step.stage}</li>
        ))}
      </ol>
      <div className="funnel-shapes">
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          {steps.map((step, i) => (
            <path
              key={step.stage}
              d={shape(i, slot, half(step), half(steps[i + 1] ?? step))}
              fill={STAGE_COLOURS[step.stage].fill}
              {...explain(`${step.stage}: ${money(step.value)}, ${plural(step.count, "deal")}`)}
            />
          ))}
        </svg>
        {steps.slice(1).map((step, i) => {
          const before = steps[i];
          if (!before.value) return null;
          const share = Math.round((step.value / before.value) * 100);
          return (
            <span
              key={step.stage}
              className="share num"
              style={{ left: `${((i + 1) * 100) / steps.length}%` }}
              {...explain(`${share}% of ${before.stage} value reached ${step.stage}`)}
            >
              {share}%
            </span>
          );
        })}
      </div>
      <ol className="funnel-row" style={columns} aria-label="Value that reached each stage">
        {steps.map((step) => (
          <li key={step.stage}>
            <span className="hidden">{step.stage}: </span>
            <strong className="num">{shortMoney(step.value)}</strong>
            <small>{plural(step.count, "deal")}</small>
          </li>
        ))}
      </ol>
      {tip && (
        <div className="chart-tip floating" style={tip.style}>
          {tip.text}
        </div>
      )}
    </div>
  );
}
