import React from "react";
import { UiIcon } from "./UiIcon";

export interface HabitCell {
  /** ISO date used as the stable cell key, e.g. "2026-11-30". */
  date: string;
  /** 0 = none, 4 = strongest check-in. */
  level: number;
  note?: string;
}

export interface HabitStreakGridProps {
  /** Ordered check-in cells; each group of 7 renders as one column (Mon→Sun). */
  cells: HabitCell[];
  label?: string;
  /** Current consecutive-day streak, shown as a badge when > 0. */
  streak?: number;
  /** Personal best, shown in the footer when provided. */
  best?: number;
  weekdays?: string[];
  legend?: boolean;
  className?: string;
  onCellClick?: (cell: HabitCell) => void;
}

const LEVEL_CLASS = [
  "bg-zinc-100 dark:bg-zinc-800",
  "bg-emerald-200 dark:bg-emerald-950",
  "bg-emerald-300 dark:bg-emerald-800",
  "bg-emerald-500 dark:bg-emerald-600",
  "bg-emerald-700 dark:bg-emerald-400",
];

const clampLevel = (level: number): number => Math.max(0, Math.min(4, Math.round(Number.isFinite(level) ? level : 0)));

/**
 * HabitStreakGrid - contribution-style 7-column check-in grid with streak
 * badge, legend and personal-best footer.
 */
export const HabitStreakGrid: React.FC<HabitStreakGridProps> = ({
  cells,
  label = "Daily habit",
  streak,
  best,
  weekdays = ["Mon", "", "Wed", "", "Fri", "", "Sun"],
  legend = true,
  className = "",
  onCellClick,
}) => {
  if (!cells.length) return null;

  return (
    <section
      data-habit-grid
      className={`rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 data-habit-label className="text-[13px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {label}
          </h3>
          <p className="text-[10px] text-zinc-400 dark:text-zinc-500">{cells.length} days tracked</p>
        </div>
        {typeof streak === "number" && streak > 0 ? (
          <span
            data-habit-streak={streak}
            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold tabular-nums text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
          >
            <UiIcon name="zap" size={11} />
            {streak}-day streak
          </span>
        ) : null}
      </header>

      <div className="mt-3 flex gap-1.5">
        <div aria-hidden="true" className="grid shrink-0 gap-[3px] pt-0 text-[8px] leading-[12px] text-zinc-400 dark:text-zinc-500" style={{ gridTemplateRows: "repeat(7, 12px)" }}>
          {weekdays.map((day, index) => (
            <span key={`${day}-${index}`} className="h-3">
              {day}
            </span>
          ))}
        </div>

        <div
          data-habit-cells
          className="grid gap-[3px]"
          style={{ gridTemplateRows: "repeat(7, 12px)", gridAutoFlow: "column" }}
        >
          {cells.map((cell) => {
            const level = clampLevel(cell.level);
            return (
              <button
                key={cell.date}
                type="button"
                data-habit-cell={cell.date}
                data-habit-level={level}
                title={`${cell.date}${cell.note ? ` · ${cell.note}` : ""}`}
                aria-label={`${cell.date}: level ${level} of 4`}
                onClick={() => onCellClick?.(cell)}
                className={`h-3 w-3 rounded-[3px] ${LEVEL_CLASS[level]} transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500`}
              />
            );
          })}
        </div>
      </div>

      <footer className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
        {legend ? (
          <span data-habit-legend className="inline-flex items-center gap-1 text-[9px] text-zinc-400 dark:text-zinc-500">
            Less
            {LEVEL_CLASS.map((tone, index) => (
              <span key={index} aria-hidden="true" className={`h-2.5 w-2.5 rounded-[2px] ${tone}`} />
            ))}
            More
          </span>
        ) : (
          <span />
        )}
        {typeof best === "number" ? (
          <span data-habit-best className="text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
            Best {best} days
          </span>
        ) : null}
      </footer>
    </section>
  );
};

export default HabitStreakGrid;
