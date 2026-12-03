import React from "react";
import { UiIcon } from "./UiIcon";

export interface LeaderboardRow {
  id: string;
  name: string;
  points: number;
  avatar?: string;
  you?: boolean;
}

export interface LeagueLeaderboardProps {
  title?: string;
  rows: LeaderboardRow[];
  /** Number of top rows promoted to the next tier. */
  promotionCount?: number;
  /** Number of bottom rows demoted. */
  demotionCount?: number;
  qualifierText?: string;
  className?: string;
  onSelect?: (row: LeaderboardRow) => void;
}

const MEDALS = ["text-amber-500", "text-zinc-400", "text-amber-700"];

const initialOf = (name: string): string => (name.trim().charAt(0) || "?").toUpperCase();

/**
 * LeagueLeaderboard - ranked league table with top-3 medal colors, promotion
 * and demotion zone separators and an optional highlighted "you" row.
 */
export const LeagueLeaderboard: React.FC<LeagueLeaderboardProps> = ({
  title = "League",
  rows,
  promotionCount = 0,
  demotionCount = 0,
  qualifierText,
  className = "",
  onSelect,
}) => {
  return (
    <section
      data-league-leaderboard
      className={`rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex items-center justify-between">
        <h3 data-league-title className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
        </h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
          <UiIcon name="zap" size={10} />
          Weekly
        </span>
      </header>

      {qualifierText ? (
        <p data-league-qualifier className="mt-2 rounded-xl bg-zinc-50 px-3 py-2 text-[11px] leading-4 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
          {qualifierText}
        </p>
      ) : null}

      <ol data-league-rows className="mt-3">
        {rows.map((row, index) => {
          const promoted = promotionCount > 0 && index < promotionCount;
          const demoted = demotionCount > 0 && (index === rows.length - demotionCount || index > rows.length - demotionCount);
          const isYou = Boolean(row.you);
          const medal = MEDALS[index];
          return (
            <li
              key={row.id}
              data-league-row={row.id}
              data-league-you={isYou || undefined}
              className={`flex items-center gap-2.5 rounded-xl py-1.5 pl-1 pr-2 ${
                isYou ? "bg-emerald-50/70 dark:bg-emerald-950/30" : ""
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-6 shrink-0 text-center text-[13px] font-bold tabular-nums ${
                  index < 3 ? medal : "text-zinc-400 dark:text-zinc-500"
                }`}
              >
                {index + 1}
              </span>
              {row.avatar ? (
                <img
                  src={row.avatar}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {initialOf(row.name)}
                </span>
              )}
              <button
                type="button"
                data-league-name
                onClick={() => onSelect?.(row)}
                className={`min-w-0 flex-1 truncate text-left text-[12px] font-medium ${
                  isYou ? "font-semibold text-emerald-700 dark:text-emerald-300" : "text-zinc-700 dark:text-zinc-200"
                }`}
              >
                {row.name}
                {isYou ? <span className="ml-1 text-[9px] font-semibold text-emerald-500">You</span> : null}
              </button>
              <span data-league-points className="shrink-0 text-[11px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">
                {row.points.toLocaleString("en-US")} XP
              </span>
              {promoted ? (
                <span
                  data-league-zone="promote"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                >
                  <UiIcon name="arrow-up" size={9} />
                  Promote
                </span>
              ) : null}
              {demoted ? (
                <span
                  data-league-zone="demote"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-500 dark:bg-rose-950/60 dark:text-rose-400"
                >
                  <UiIcon name="arrow-down" size={9} />
                  Demo
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {promotionCount > 0 || demotionCount > 0 ? (
        <p data-league-legend className="mt-2 border-t border-zinc-100 pt-2 text-[10px] leading-4 text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">
          {promotionCount > 0 ? <span className="text-emerald-500">↑ top {promotionCount}</span> : null}
          {promotionCount > 0 && demotionCount > 0 ? " · " : null}
          {demotionCount > 0 ? <span className="text-rose-400">↓ bottom {demotionCount}</span> : null}{" "}
          move after the weekly reset.
        </p>
      ) : null}
    </section>
  );
};

export default LeagueLeaderboard;