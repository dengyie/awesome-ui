import React, { useState } from "react";

export interface InsightSource {
  id: string;
  name: string;
  paused?: boolean;
}

export interface InsightSuggestion {
  id: string;
  sourceId: string;
  sourceName?: string;
  rawExcerpt: string;
  insight: string;
  confidence?: number;
}

export type InsightAction = "accept" | "idea" | "insight" | "delete";

export interface InsightReviewQueueProps {
  title?: string;
  sources?: InsightSource[];
  suggestions?: InsightSuggestion[];
  creditUsage?: { used: number; total: number };
  acceptLabel?: string;
  ideaLabel?: string;
  insightLabel?: string;
  deleteLabel?: string;
  addSourceLabel?: string;
  pausedLabel?: string;
  /** accept marks the row accepted; delete removes it; idea/insight mark it routed */
  onAction?: (id: string, action: InsightAction) => void;
  onSourceToggle?: (id: string) => void;
  onSourceAdd?: () => void;
  className?: string;
}

const ACTION_TONE: Record<InsightAction, string> = {
  accept: "bg-emerald-600 text-white hover:bg-emerald-500",
  idea: "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
  insight: "border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800",
  delete: "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40",
};

const ROUTED_LABEL: Record<InsightAction, string> = {
  accept: "Accepted",
  idea: "Routed to ideas",
  insight: "Moved to insights",
  delete: "Deleted",
};

export default function InsightReviewQueue({
  title = "Autopilot review",
  sources = [],
  suggestions = [],
  creditUsage,
  acceptLabel = "Looks good",
  ideaLabel = "Make idea",
  insightLabel = "Move insight",
  deleteLabel = "Delete",
  addSourceLabel = "Add source",
  pausedLabel = "Paused",
  onAction,
  onSourceToggle,
  onSourceAdd,
  className = "",
}: InsightReviewQueueProps) {
  const [acted, setActed] = useState<Record<string, InsightAction>>({});
  const [paused, setPaused] = useState<Record<string, boolean>>({});

  const pending = suggestions.filter((s) => !acted[s.id]);
  const routed = suggestions.filter((s) => acted[s.id] && acted[s.id] !== "delete");

  const act = (id: string, action: InsightAction) => {
    setActed((prev) => ({ ...prev, [id]: action }));
    onAction?.(id, action);
  };

  const toggleSource = (id: string) => {
    setPaused((prev) => ({ ...prev, [id]: !prev[id] }));
    onSourceToggle?.(id);
  };

  return (
    <div data-insight-review-queue className={`rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${className}`}>
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <span data-insight-review-title className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{title}</span>
        {creditUsage ? (
          <span data-insight-review-credit className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
            Credit usage {creditUsage.used}/{creditUsage.total}
          </span>
        ) : null}
      </div>

      <div className="grid gap-3 p-4 md:grid-cols-[150px_1fr]">
        <div data-insight-review-sources className="space-y-1.5 border-zinc-200 md:border-r md:pr-3 dark:border-zinc-800">
          {sources.map((source) => {
            const isPaused = paused[source.id] ?? !!source.paused;
            return (
              <button
                key={source.id}
                type="button"
                data-insight-review-source={source.id}
                onClick={() => toggleSource(source.id)}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <span className="truncate">{source.name}</span>
                {isPaused ? (
                  <span className="ml-1 shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                    {pausedLabel}
                  </span>
                ) : (
                  <span className="ml-1 shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[9px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">Active</span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            data-insight-review-source-add
            onClick={() => onSourceAdd?.()}
            className="w-full rounded-md border border-dashed border-zinc-300 px-2 py-1.5 text-left text-xs text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            + {addSourceLabel}
          </button>
        </div>

        <div data-insight-review-list className="space-y-3">
          {pending.map((suggestion) => (
            <div
              key={suggestion.id}
              data-insight-review-row={suggestion.id}
              className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                <div className="flex-1 rounded-md bg-zinc-50 px-2.5 py-2 dark:bg-zinc-800/70">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                    {suggestion.sourceName ?? sources.find((s) => s.id === suggestion.sourceId)?.name ?? "Source"}
                  </p>
                  <p data-insight-review-raw className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{suggestion.rawExcerpt}</p>
                </div>
                <span aria-hidden="true" className="hidden self-center text-zinc-400 sm:block">→</span>
                <div className="flex-1 rounded-md border border-violet-200 bg-violet-50/60 px-2.5 py-2 dark:border-violet-900/60 dark:bg-violet-950/30">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-violet-500 dark:text-violet-300">
                    AI insight{typeof suggestion.confidence === "number" ? ` · ${suggestion.confidence}%` : ""}
                  </p>
                  <p data-insight-review-insight className="mt-1 text-xs text-zinc-700 dark:text-zinc-200">{suggestion.insight}</p>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-insight-review-act={suggestion.id}
                  data-insight-review-action="accept"
                  onClick={() => act(suggestion.id, "accept")}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${ACTION_TONE.accept}`}
                >
                  ✓ {acceptLabel}
                </button>
                <button
                  type="button"
                  data-insight-review-act={suggestion.id}
                  data-insight-review-action="idea"
                  onClick={() => act(suggestion.id, "idea")}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${ACTION_TONE.idea}`}
                >
                  {ideaLabel}
                </button>
                <button
                  type="button"
                  data-insight-review-act={suggestion.id}
                  data-insight-review-action="insight"
                  onClick={() => act(suggestion.id, "insight")}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${ACTION_TONE.insight}`}
                >
                  {insightLabel}
                </button>
                <button
                  type="button"
                  data-insight-review-act={suggestion.id}
                  data-insight-review-action="delete"
                  onClick={() => act(suggestion.id, "delete")}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${ACTION_TONE.delete}`}
                >
                  {deleteLabel}
                </button>
              </div>
            </div>
          ))}

          {routed.map((suggestion) => (
            <div
              key={suggestion.id}
              data-insight-review-done={suggestion.id}
              className="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50/60 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-800/40"
            >
              <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">{suggestion.insight}</span>
              <span data-insight-review-state={suggestion.id} className="ml-2 shrink-0 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                {ROUTED_LABEL[acted[suggestion.id]]}
              </span>
            </div>
          ))}

          {pending.length === 0 ? (
            <p data-insight-review-empty className="py-4 text-center text-xs text-zinc-400 dark:text-zinc-500">
              All caught up — nothing left to review.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
