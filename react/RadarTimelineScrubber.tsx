import React from "react";

export interface RadarLegendBand {
  label: string;
  /** Any CSS color, e.g. "#7c3aed". */
  color: string;
}

export interface RadarTimelineScrubberProps {
  /** Frame labels in playback order, e.g. ["11:00", "11:15", …]. */
  frames: string[];
  /** Controlled frame index. */
  index?: number;
  playing?: boolean;
  /** Selected look-ahead window, e.g. "1h" / "12h". */
  range?: string;
  ranges?: string[];
  legend?: RadarLegendBand[];
  className?: string;
  onFrameChange?: (index: number) => void;
  onTogglePlay?: () => void;
  onRangeChange?: (range: string) => void;
}

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

const DEFAULT_LEGEND: RadarLegendBand[] = [
  { label: "Extreme", color: "#7c3aed" },
  { label: "Heavy", color: "#6366f1" },
  { label: "Moderate", color: "#38bdf8" },
  { label: "Light", color: "#a7f3d0" },
];

/**
 * RadarTimelineScrubber - precipitation radar playback panel: play toggle,
 * frame label, clickable tick track, look-ahead range switch and colour legend.
 */
export const RadarTimelineScrubber: React.FC<RadarTimelineScrubberProps> = ({
  frames,
  index = 0,
  playing = false,
  range,
  ranges = ["1h", "12h"],
  legend = DEFAULT_LEGEND,
  className = "",
  onFrameChange,
  onTogglePlay,
  onRangeChange,
}) => {
  if (!frames.length) return null;

  const active = clamp(Math.round(index), 0, frames.length - 1);
  const activeRange = range ?? ranges[0];

  const handleTrack = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!onFrameChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const ratio = clamp((event.clientX - rect.left) / width, 0, 1);
    onFrameChange(Math.round(ratio * (frames.length - 1)));
  };

  return (
    <section
      data-radar-timeline
      className={`rounded-2xl border border-zinc-700/60 bg-zinc-900/95 p-3.5 text-white shadow-xl backdrop-blur ${className}`}
    >
      <div className="flex items-center gap-3">
        <button
          type="button"
          data-radar-play
          aria-label={playing ? "Pause radar playback" : "Play radar playback"}
          aria-pressed={playing}
          onClick={onTogglePlay}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-900 transition-transform hover:scale-105 active:scale-95"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-4 w-4">
            <path d={playing ? "M8 5h3v14H8zM13 5h3v14h-3z" : "M8 5v14l11-7z"} />
          </svg>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p data-radar-frame-label className="text-[12px] font-semibold tabular-nums">
              {frames[active]}
            </p>
            <p className="text-[10px] tabular-nums text-white/45">
              {active + 1}/{frames.length}
            </p>
          </div>

          <div
            data-radar-track
            role="slider"
            aria-label="Radar frame"
            aria-valuemin={0}
            aria-valuemax={frames.length - 1}
            aria-valuenow={active}
            tabIndex={0}
            onClick={handleTrack}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") onFrameChange?.(clamp(active + 1, 0, frames.length - 1));
              if (event.key === "ArrowLeft") onFrameChange?.(clamp(active - 1, 0, frames.length - 1));
            }}
            className="relative mt-2 cursor-pointer py-1.5"
          >
            <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/20" />
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sky-400"
              style={{ width: `${(active / Math.max(1, frames.length - 1)) * 100}%` }}
            />
            <span aria-hidden="true" className="relative flex items-center justify-between">
              {frames.map((frame, tick) => (
                <span
                  key={`${frame}-${tick}`}
                  data-radar-tick={tick}
                  className={`h-1.5 w-1.5 rounded-full ${tick <= active ? "bg-sky-300" : "bg-white/40"}`}
                />
              ))}
            </span>
            <span
              aria-hidden="true"
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-900 bg-white shadow"
              style={{ left: `${(active / Math.max(1, frames.length - 1)) * 100}%` }}
            />
          </div>
        </div>

        <div data-radar-ranges role="group" aria-label="Look-ahead window" className="flex shrink-0 rounded-full bg-white/10 p-0.5">
          {ranges.map((option) => {
            const on = option === activeRange;
            return (
              <button
                key={option}
                type="button"
                data-radar-range={option}
                aria-pressed={on}
                onClick={() => onRangeChange?.(option)}
                className={`rounded-full px-2 py-1 text-[10px] font-semibold transition-colors ${
                  on ? "bg-white text-zinc-900" : "text-white/60 hover:text-white"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <div data-radar-legend className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2">
        {legend.map((band) => (
          <span key={band.label} className="inline-flex items-center gap-1 text-[9px] text-white/60">
            <span aria-hidden="true" className="h-1.5 w-4 rounded-full" style={{ backgroundColor: band.color }} />
            {band.label}
          </span>
        ))}
      </div>
    </section>
  );
};

export default RadarTimelineScrubber;
