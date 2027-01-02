type Props = { value: number; colour: string; size?: number; width?: number };

/** A small ring filled to the probability. The number beside it says the same. */
export function ProbabilityRing({ value, colour, size = 17, width = 3 }: Props) {
  const radius = (size - width) / 2;
  const around = 2 * Math.PI * radius;
  const circle = {
    cx: size / 2,
    cy: size / 2,
    r: radius,
    fill: "none",
    strokeWidth: width,
  };
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle {...circle} stroke="var(--ring-track)" />
      {value > 0 && (
        <circle
          {...circle}
          stroke={colour}
          strokeLinecap={value < 100 ? "round" : "butt"}
          strokeDasharray={`${(around * value) / 100} ${around}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </svg>
  );
}
