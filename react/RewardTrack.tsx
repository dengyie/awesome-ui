import React from "react";
import { UiIcon } from "./UiIcon";

export interface RewardMilestone {
  id: string;
  label: string;
  description?: string;
  /** XP required to unlock the reward. */
  threshold: number;
  claimed?: boolean;
}

export interface RewardTrackProps {
  title?: string;
  subtitle?: string;
  /** XP earned so far. */
  progress: number;
  /** XP needed to complete the track. */
  target: number;
  rewards: RewardMilestone[];
  claimLabel?: string;
  claimedLabel?: string;
  className?: string;
  onClaim?: (reward: RewardMilestone) => void;
  onSelect?: (reward: RewardMilestone) => void;
}

/**
 * RewardTrack - season-pass style progress bar with a vertical list of XP
 * milestones, locked/claimable/claimed states and per-reward claim actions.
 */
export const RewardTrack: React.FC<RewardTrackProps> = ({
  title = "Season pass",
  subtitle,
  progress,
  target,
  rewards,
  claimLabel = "Claim",
  claimedLabel = "Claimed",
  className = "",
  onClaim,
  onSelect,
}) => {
  const safeTarget = Math.max(1, target);
  const pct = Math.max(0, Math.min(100, Math.round((progress / safeTarget) * 100)));
  const milestones = rewards.slice().sort((a, b) => a.threshold - b.threshold);

  return (
    <section
      data-reward-track
      className={`rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 data-reward-title className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {title}
          </h3>
          {subtitle ? <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{subtitle}</p> : null}
        </div>
        <span
          data-reward-progress-label
          className="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-violet-600 dark:bg-violet-950/50 dark:text-violet-300"
        >
          {progress.toLocaleString("en-US")} / {target.toLocaleString("en-US")} XP
        </span>
      </header>

      <div className="mt-3">
        <div
          data-reward-bar
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={safeTarget}
          aria-valuenow={Math.min(progress, safeTarget)}
          aria-label={`${title} progress`}
          className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
        >
          <span
            className="block h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-[width] duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[9px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
          <span>{pct}% complete</span>
          <span>{Math.max(0, safeTarget - progress).toLocaleString("en-US")} XP to go</span>
        </div>
      </div>

      <ol data-reward-list className="mt-3 space-y-1">
        {milestones.map((reward) => {
          const unlocked = progress >= reward.threshold;
          const claimed = Boolean(reward.claimed);
          return (
            <li
              key={reward.id}
              data-reward-item={reward.id}
              data-reward-state={claimed ? "claimed" : unlocked ? "unlocked" : "locked"}
              className="flex items-center gap-2.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
            >
              <span
                aria-hidden="true"
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  claimed
                    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                    : unlocked
                      ? "bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300"
                      : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
                }`}
              >
                <UiIcon name={claimed ? "check" : unlocked ? "star" : "lock"} size={15} />
              </span>
              <button
                type="button"
                data-reward-name
                onClick={() => onSelect?.(reward)}
                className="min-w-0 flex-1 text-left"
              >
                <span
                  className={`block truncate text-[12px] font-medium ${
                    unlocked ? "text-zinc-800 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500"
                  }`}
                >
                  {reward.label}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-zinc-400 dark:text-zinc-500">
                  {reward.description ?? `${reward.threshold.toLocaleString("en-US")} XP`}
                </span>
              </button>
              {claimed ? (
                <span
                  data-reward-claimed
                  className="shrink-0 text-[10px] font-semibold text-emerald-500 dark:text-emerald-400"
                >
                  {claimedLabel}
                </span>
              ) : unlocked ? (
                <button
                  type="button"
                  data-reward-claim={reward.id}
                  onClick={() => onClaim?.(reward)}
                  className="shrink-0 rounded-full bg-violet-600 px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
                >
                  {claimLabel}
                </button>
              ) : (
                <span data-reward-threshold className="shrink-0 text-[10px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
                  {reward.threshold.toLocaleString("en-US")} XP
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
};

export default RewardTrack;