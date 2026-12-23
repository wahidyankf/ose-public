import type { ReactElement } from "react";

const DEFAULT_SIZE = 80;
const DEFAULT_STROKE = 6;
const DIAMETER_FACTOR = 2;
const FULL_PERCENT = 100;

export interface ProgressRingProps {
  size?: number;
  stroke?: number;
  progress: number;
  color?: string;
  bg?: string;
}

export function ProgressRing({
  size = DEFAULT_SIZE,
  stroke = DEFAULT_STROKE,
  progress,
  color = "var(--hue-teal)",
  bg = "var(--warm-100)",
}: Readonly<ProgressRingProps>): ReactElement {
  const radius = (size - stroke) / DIAMETER_FACTOR;
  const circ = DIAMETER_FACTOR * Math.PI * radius;
  const clampedProgress = Math.max(0, Math.min(1, progress));

  const percent = Math.round(clampedProgress * FULL_PERCENT);

  return (
    <>
      <progress
        className="sr-only"
        value={percent}
        max={FULL_PERCENT}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={FULL_PERCENT}
      />
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
        <circle
          cx={size / DIAMETER_FACTOR}
          cy={size / DIAMETER_FACTOR}
          r={radius}
          fill="none"
          stroke={bg}
          strokeWidth={stroke}
        />
        <circle
          cx={size / DIAMETER_FACTOR}
          cy={size / DIAMETER_FACTOR}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - clampedProgress)}
          style={{ transition: "stroke-dashoffset 1s linear, stroke 300ms" }}
        />
      </svg>
    </>
  );
}
