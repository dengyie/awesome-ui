import React from "react";
import { UiIcon } from "./UiIcon";

export interface LyricLine {
  /** Start time in seconds. */
  time: number;
  text: string;
}

export interface LyricsSyncViewProps {
  title: string;
  artist: string;
  lines: LyricLine[];
  cover?: string;
  /** Controlled active line index; derived from `time` when omitted. */
  activeIndex?: number;
  /** Current playback time in seconds, used when `activeIndex` is absent. */
  time?: number;
  /** Track length in seconds; defaults to the last lyric timestamp. */
  duration?: number;
  className?: string;
  onSeek?: (time: number, index: number) => void;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const mmss = (seconds: number): string => {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

/**
 * LyricsSyncView - album art plus a vertically scrolling lyric sheet whose
 * active line is highlighted and tappable for seeking.
 */
export const LyricsSyncView: React.FC<LyricsSyncViewProps> = ({
  title,
  artist,
  lines,
  cover,
  activeIndex,
  time = 0,
  duration,
  className = "",
  onSeek,
}) => {
  if (!lines.length) return null;

  const active = typeof activeIndex === "number"
    ? clamp(Math.round(activeIndex), 0, lines.length - 1)
    : lines.reduce((last, line, index) => (line.time <= time ? index : last), 0);
  const total = duration && duration > 0 ? duration : lines[lines.length - 1]?.time ?? 0;
  const elapsed = typeof activeIndex === "number" ? lines[active]?.time ?? 0 : clamp(time, 0, total);
  const progress = total > 0 ? clamp((elapsed / total) * 100, 0, 100) : 0;

  return (
    <section
      data-lyrics-view
      className={`grid gap-5 rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950 p-5 text-white sm:grid-cols-[190px_minmax(0,1fr)] ${className}`}
    >
      <div className="min-w-0">
        <div
          data-lyrics-cover
          className="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400 shadow-lg"
        >
          {cover ? (
            <img src={cover} alt={`${title} cover`} className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} aria-hidden="true" className="absolute inset-0 m-auto h-16 w-16 text-white/70">
              <path d="M9 18V6l10-2v12" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="6.5" cy="18" r="2.5" />
              <circle cx="16.5" cy="16" r="2.5" />
            </svg>
          )}
        </div>
        <div className="mt-3">
          <p data-lyrics-title className="truncate text-sm font-semibold">{title}</p>
          <p data-lyrics-artist className="truncate text-[11px] text-white/60">{artist}</p>
        </div>
        <div className="mt-3 flex items-center justify-between text-[10px] tabular-nums text-white/50">
          <span data-lyrics-elapsed>{mmss(elapsed)}</span>
          <span data-lyrics-duration>{mmss(total)}</span>
        </div>
        <div aria-hidden="true" className="mt-1 h-1 overflow-hidden rounded-full bg-white/15">
          <span data-lyrics-progress className="block h-full rounded-full bg-white/80" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="relative min-w-0">
        <ol data-lyrics-lines className="max-h-[300px] space-y-1 overflow-y-auto pr-1">
          {lines.map((line, index) => {
            const isActive = index === active;
            const past = index < active;
            return (
              <li key={`${line.time}-${index}`}>
                <button
                  type="button"
                  data-lyrics-line={index}
                  data-lyrics-active={isActive ? "true" : undefined}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => onSeek?.(line.time, index)}
                  className={`flex w-full items-baseline gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${
                    isActive
                      ? "bg-white/10 text-white"
                      : past
                        ? "text-white/45 hover:bg-white/5"
                        : "text-white/30 hover:bg-white/5 hover:text-white/60"
                  }`}
                >
                  <span className={`w-8 shrink-0 text-[9px] tabular-nums ${isActive ? "text-white/60" : "text-white/25"}`}>
                    {mmss(line.time)}
                  </span>
                  <span className={`min-w-0 text-[13px] leading-6 ${isActive ? "font-semibold" : "font-normal"}`}>
                    {line.text}
                  </span>
                  {isActive ? <UiIcon name="mic" size={12} className="ml-auto shrink-0 text-white/60" /> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

export default LyricsSyncView;
