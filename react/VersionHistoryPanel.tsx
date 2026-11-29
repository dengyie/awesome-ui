import React, { useState } from "react";

export interface VersionEntry {
  id: string;
  author: string;
  avatarUrl?: string;
  initials?: string;
  time: string;
  summary?: string;
  current?: boolean;
}

export interface VersionHistoryPanelProps {
  title?: string;
  versions?: VersionEntry[];
  selectedId?: string;
  restoreLabel?: string;
  emptyText?: string;
  onSelect?: (id: string) => void;
  onRestore?: (id: string) => void;
  className?: string;
}

const initialsOf = (entry: VersionEntry) =>
  entry.initials ??
  entry.author
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function VersionHistoryPanel({
  title = "Version history",
  versions = [],
  selectedId,
  restoreLabel = "Restore version",
  emptyText = "No versions yet — edits will appear here.",
  onSelect,
  onRestore,
  className = "",
}: VersionHistoryPanelProps) {
  const [selected, setSelected] = useState<string | undefined>(
    selectedId ?? versions.find((v) => v.current)?.id ?? versions[0]?.id
  );

  const current = selected ? versions.find((v) => v.id === selected) : undefined;

  const select = (id: string) => {
    setSelected(id);
    onSelect?.(id);
  };

  return (
    <div data-version-history className={`rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${className}`}>
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <span data-version-history-title className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{title}</span>
        <span className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{versions.length}</span>
      </div>

      {versions.length === 0 ? (
        <p data-version-history-empty className="px-4 py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">
          {emptyText}
        </p>
      ) : (
        <div className="grid md:grid-cols-[180px_1fr]">
          <div data-version-history-list className="space-y-1 border-b border-zinc-200 p-2 md:border-b-0 md:border-r dark:border-zinc-800">
            {versions.map((entry) => {
              const isSelected = entry.id === selected;
              return (
                <button
                  key={entry.id}
                  type="button"
                  data-version-row={entry.id}
                  aria-pressed={isSelected}
                  onClick={() => select(entry.id)}
                  className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left ${
                    isSelected
                      ? "bg-violet-50 text-zinc-900 dark:bg-violet-950/40 dark:text-zinc-50"
                      : "text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  {entry.avatarUrl ? (
                    <img src={entry.avatarUrl} alt="" className="h-6 w-6 shrink-0 rounded-full bg-zinc-100 object-cover dark:bg-zinc-800" />
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {initialsOf(entry)}
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{entry.author}</span>
                    <span className="block truncate text-[10px] text-zinc-400 dark:text-zinc-500">{entry.time}</span>
                  </span>
                  {entry.current ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      Current
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div data-version-history-preview className="space-y-2 p-4">
            {current ? (
              <>
                <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                  Preview · {current.author} · {current.time}
                </p>
                <p data-version-history-summary className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                  {current.summary ?? "No summary for this version."}
                </p>
              </>
            ) : (
              <p className="text-xs text-zinc-400 dark:text-zinc-500">Select a version to preview.</p>
            )}
            <button
              type="button"
              data-version-history-restore={current?.id}
              disabled={!current || !!current?.current}
              onClick={() => current && onRestore?.(current.id)}
              className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white enabled:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {restoreLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
