import React from "react";
import { UiIcon } from "./UiIcon";

export interface ScoreTeam {
  name: string;
  short?: string;
  color?: string;
}

export interface ScoreEvent {
  id: string;
  minute: string;
  text: string;
  team?: "home" | "away" | "neutral";
}

export type ScoreStatus = "live" | "final" | "scheduled" | "paused";

export interface LiveScoreboardProps {
  home: ScoreTeam;
  away: ScoreTeam;
  homeScore: number;
  awayScore: number;
  clock?: string;
  period?: string;
  status?: ScoreStatus;
  competition?: string;
  events?: ScoreEvent[];
  venue?: string;
  emptyText?: string;
  className?: string;
  onEventClick?: (event: ScoreEvent) => void;
}

const STATUS_META: Record<ScoreStatus, { label: string; pill: string; dot: string }> = {
  live: {
    label: "Live",
    pill: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
    dot: "bg-rose-500",
  },
  paused: {
    label: "Half-time",
    pill: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  final: {
    label: "Final",
    pill: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    dot: "bg-zinc-400",
  },
  scheduled: {
    label: "Scheduled",
    pill: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
    dot: "bg-blue-500",
  },
};

const teamInitials = (team: ScoreTeam): string =>
  team.short || team.name.split(/\s+/).map((part) => part.charAt(0)).join("").slice(0, 3).toUpperCase();

const TeamBadge = ({ team, align }: { team: ScoreTeam; align: "left" | "right" }) => (
  <div className={`flex min-w-0 flex-1 flex-col items-center gap-1.5 ${align === "right" ? "sm:items-end" : "sm:items-start"}`}>
    <span
      aria-hidden="true"
      className="flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
      style={{ backgroundColor: team.color || "#2563eb" }}
    >
      {teamInitials(team)}
    </span>
    <span className="max-w-full truncate text-center text-[12px] font-semibold text-zinc-800 dark:text-zinc-100 sm:text-left">
      {team.name}
    </span>
  </div>
);

/**
 * LiveScoreboard - two-team score header with clock, live/final status and a
 * chronological play-by-play feed.
 */
export const LiveScoreboard: React.FC<LiveScoreboardProps> = ({
  home,
  away,
  homeScore,
  awayScore,
  clock,
  period,
  status = "live",
  competition,
  events = [],
  venue,
  emptyText = "No match events yet.",
  className = "",
  onEventClick,
}) => {
  const meta = STATUS_META[status];

  return (
    <section
      data-live-scoreboard
      data-score-status={status}
      className={`overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
        <span data-score-competition className="truncate text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          {competition ?? "Match centre"}
        </span>
        <span
          data-score-status
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.pill}`}
        >
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${meta.dot} ${status === "live" ? "animate-pulse" : ""}`} />
          {meta.label}
        </span>
      </header>

      <div data-score-board className="flex items-center gap-3 px-4 py-4">
        <TeamBadge team={home} align="left" />
        <div className="shrink-0 text-center">
          <p data-score-line className="text-4xl font-bold leading-none tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
            {homeScore}
            <span className="mx-1.5 text-zinc-300 dark:text-zinc-600">–</span>
            {awayScore}
          </p>
          {clock || period ? (
            <p data-score-clock className="mt-1.5 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
              {[clock, period].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>
        <TeamBadge team={away} align="right" />
      </div>

      <div className="border-t border-zinc-100 dark:border-zinc-800">
        <div className="flex items-center gap-1.5 px-4 pt-2.5">
          <UiIcon name="clock" size={11} className="text-zinc-400" />
          <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            Match feed
          </span>
        </div>
        {events.length === 0 ? (
          <p data-score-empty className="px-4 py-4 text-[11px] text-zinc-400 dark:text-zinc-500">
            {emptyText}
          </p>
        ) : (
          <ol data-score-events className="max-h-52 overflow-y-auto px-2 py-2">
            {events.map((event) => {
              const tone =
                event.team === "home"
                  ? "bg-blue-500"
                  : event.team === "away"
                    ? "bg-rose-500"
                    : "bg-zinc-300 dark:bg-zinc-600";
              return (
                <li key={event.id}>
                  <button
                    type="button"
                    data-score-event={event.id}
                    onClick={() => onEventClick?.(event)}
                    className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
                  >
                    <span data-score-minute className="w-9 shrink-0 pt-0.5 text-right text-[10px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">
                      {event.minute}
                    </span>
                    <span aria-hidden="true" className={`mt-1 h-2 w-2 shrink-0 rounded-full ${tone}`} />
                    <span className="min-w-0 flex-1 text-[11px] leading-4 text-zinc-600 dark:text-zinc-300">{event.text}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {venue ? (
        <footer data-score-venue className="border-t border-zinc-100 px-4 py-2 text-[10px] text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">
          {venue}
        </footer>
      ) : null}
    </section>
  );
};

export default LiveScoreboard;