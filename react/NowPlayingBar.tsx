import React from "react";
import { UiIcon } from "./UiIcon";

export interface NowPlayingBarProps {
  title: string;
  artist: string;
  artwork?: string;
  playing?: boolean;
  /** Current position in seconds. */
  position?: number;
  /** Track length in seconds. */
  duration?: number;
  liked?: boolean;
  /** Number shown next to the queue button; hides when zero/undefined. */
  queueCount?: number;
  className?: string;
  onTogglePlay?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSeek?: (ratio: number) => void;
  onLike?: () => void;
  onQueue?: () => void;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const mmss = (seconds: number): string => {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

const TransportButton = ({
  label,
  path,
  onClick,
  primary = false,
}: {
  label: string;
  path: string;
  onClick?: () => void;
  primary?: boolean;
}) => (
  <button
    type="button"
    data-now-playing-action={label.toLowerCase().replace(/\s+/g, "-")}
    aria-label={label}
    onClick={onClick}
    className={
      primary
        ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-transform hover:scale-105 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900"
        : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
    }
  >
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={primary ? "h-5 w-5" : "h-4 w-4"}>
      <path d={path} />
    </svg>
  </button>
);

/**
 * NowPlayingBar - docked transport bar: artwork, track metadata, like toggle,
 * seekable progress line, prev/play/next and a queue shortcut.
 */
export const NowPlayingBar: React.FC<NowPlayingBarProps> = ({
  title,
  artist,
  artwork,
  playing = false,
  position = 0,
  duration = 0,
  liked = false,
  queueCount,
  className = "",
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onLike,
  onQueue,
}) => {
  const safeDuration = duration > 0 ? duration : 0;
  const current = clamp(position, 0, safeDuration || position);
  const ratio = safeDuration > 0 ? clamp(current / safeDuration, 0, 1) : 0;

  const handleSeek = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onSeek || safeDuration <= 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    onSeek(clamp((event.clientX - rect.left) / width, 0, 1));
  };

  return (
    <div
      data-now-playing
      className={`flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <div
        data-now-playing-artwork
        className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400"
      >
        {artwork ? (
          <img src={artwork} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true" className="h-6 w-6 text-white/80">
            <path d="M9 18V6l10-2v12" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="6.5" cy="18" r="2.5" />
            <circle cx="16.5" cy="16" r="2.5" />
          </svg>
        )}
        {playing ? (
          <span aria-hidden="true" className="absolute bottom-1 right-1 flex gap-[2px]">
            <span className="h-2 w-[2px] animate-pulse rounded-full bg-white/90" />
            <span className="h-3 w-[2px] animate-pulse rounded-full bg-white/70" />
            <span className="h-1.5 w-[2px] animate-pulse rounded-full bg-white/50" />
          </span>
        ) : null}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p data-now-playing-title className="truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">
            {title}
          </p>
          <button
            type="button"
            data-now-playing-like
            aria-label={liked ? "Remove from favourites" : "Add to favourites"}
            aria-pressed={liked}
            onClick={onLike}
            className={`shrink-0 rounded-full p-1 transition-colors ${liked ? "text-rose-500" : "text-zinc-300 hover:text-zinc-500 dark:text-zinc-600 dark:hover:text-zinc-400"}`}
          >
            <svg viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.8} aria-hidden="true" className="h-3.5 w-3.5">
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        <p data-now-playing-artist className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
          {artist}
        </p>

        <div className="mt-1 flex items-center gap-2">
          <span data-now-playing-elapsed className="w-7 shrink-0 text-right text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
            {mmss(current)}
          </span>
          <div
            data-now-playing-track
            role="slider"
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(safeDuration)}
            aria-valuenow={Math.round(current)}
            tabIndex={0}
            onClick={handleSeek}
            onKeyDown={(event) => {
              if (!onSeek || safeDuration <= 0) return;
              if (event.key === "ArrowRight") onSeek(clamp(ratio + 0.05, 0, 1));
              if (event.key === "ArrowLeft") onSeek(clamp(ratio - 0.05, 0, 1));
            }}
            className="group relative flex-1 cursor-pointer py-1.5"
          >
            <span aria-hidden="true" className="block h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <span data-now-playing-progress className="block h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style={{ width: `${ratio * 100}%` }} />
            </span>
            <span
              aria-hidden="true"
              className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-900 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-zinc-100"
              style={{ left: `${ratio * 100}%` }}
            />
          </div>
          <span data-now-playing-duration className="w-7 shrink-0 text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
            {mmss(safeDuration)}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <TransportButton label="Previous" path="M19 20 9 12l10-8v16ZM5 4v16" onClick={onPrev} />
        <TransportButton
          label={playing ? "Pause" : "Play"}
          path={playing ? "M8 5h3v14H8zM13 5h3v14h-3z" : "M8 5v14l11-7z"}
          primary
          onClick={onTogglePlay}
        />
        <TransportButton label="Next" path="M5 4l10 8-10 8V4Zm14 0v16" onClick={onNext} />
        <button
          type="button"
          data-now-playing-queue
          aria-label="Open play queue"
          onClick={onQueue}
          className="relative ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden="true" className="h-4 w-4">
            <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
          </svg>
          {queueCount && queueCount > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[8px] font-semibold text-white">
              {queueCount > 99 ? "99+" : queueCount}
            </span>
          ) : null}
        </button>
      </div>
    </div>
  );
};

export default NowPlayingBar;
