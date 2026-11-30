import React from "react";

export type RingTone = "rose" | "emerald" | "sky" | "amber" | "indigo" | "violet";

export interface ActivityRing {
  id: string;
  label: string;
  value: number;
  goal: number;
  /** Unit printed after the numbers, e.g. "kcal" / "min" / "h". */
  unit?: string;
  tone?: RingTone;
}

export interface ActivityRingsProps {
  /** 1–4 rings, drawn outermost first. */
  rings: ActivityRing[];
  /** Overall square size in px. */
  size?: number;
  strokeWidth?: number;
  /** Gap between ring bands in px. */
  gap?: number;
  legend?: boolean;
  /** Optional caption under the legend. */
  caption?: string;
  className?: string;
}

const TONES: Record<RingTone, string> = {
  rose: "#f43f5e",
  emerald: "#10b981",
  sky: "#0ea5e9",
  amber: "#f59e0b",
  indigo: "#6366f1",
  violet: "#8b5cf6",
};

const fmt = (n: number): string => (Number.isFinite(n) ? n.toLocaleString("en-US") : "0");

export const ActivityRings: React.FC<ActivityRingsProps> = ({
  rings,
  size = 176,
  strokeWidth = 14,
  gap = 4,
  legend = true,
  caption,
  className = "",
}) => {
  const list = rings.slice(0, 4);
  if (!list.length) return null;

  const center = size / 2;
  const ringStep = strokeWidth + gap;

  return (
    <div
      data-activity-rings
      className={`flex flex-col items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row sm:items-center sm:gap-6 ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={list.map((ring) => `${ring.label} ${fmt(ring.value)} of ${fmt(ring.goal)}`).join(", ")}
        className="shrink-0"
      >
        {list.map((ring, index) => {
          const radius = center - strokeWidth / 2 - index * ringStep;
          const circumference = 2 * Math.PI * radius;
          const goal = ring.goal > 0 ? ring.goal : 1;
          const ratio = Math.max(0, Math.min(1, ring.value / goal));
          const color = TONES[ring.tone ?? "rose"] ?? TONES.rose;
          return (
            <g key={ring.id} data-ring-id={ring.id} data-ring-ratio={ratio.toFixed(3)}>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                strokeWidth={strokeWidth}
                className="stroke-zinc-100 dark:stroke-zinc-800"
              />
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${circumference} ${circumference}`}
                strokeDashoffset={circumference * (1 - ratio)}
                transform={`rotate(-90 ${center} ${center})`}
              />
            </g>
          );
        })}
      </svg>

      {legend && (
        <div className="w-full min-w-0 space-y-2.5">
          {list.map((ring) => {
            const goal = ring.goal > 0 ? ring.goal : 1;
            const pct = Math.round((ring.value / goal) * 100);
            const color = TONES[ring.tone ?? "rose"] ?? TONES.rose;
            const done = pct >= 100;
            return (
              <div key={ring.id} data-ring-legend={ring.id} className="flex items-center justify-between gap-3">
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="truncate text-[12px] font-medium text-zinc-700 dark:text-zinc-200">{ring.label}</span>
                </span>
                <span className="flex items-baseline gap-1.5">
                  <span className="tabular-nums text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">
                    {fmt(ring.value)}
                  </span>
                  <span className="text-[11px] text-zinc-400 dark:text-zinc-500">
                    / {fmt(ring.goal)} {ring.unit ?? ""}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                      done
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                    }`}
                  >
                    {pct}%
                  </span>
                </span>
              </div>
            );
          })}
          {caption ? <p className="text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">{caption}</p> : null}
        </div>
      )}
    </div>
  );
};

export default ActivityRings;
