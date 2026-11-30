import React from "react";
import { UiIcon } from "./UiIcon";

export type SeatTone = "amber" | "emerald" | "indigo" | "rose" | "zinc";

export interface SeatTier {
  id: string;
  label: string;
  /** Price badge printed under the seat, e.g. "$32". */
  price?: string;
  tone?: SeatTone;
}

export interface SeatInfo {
  /** Seat id, built as `${row}${letter}` — e.g. "16D". */
  id: string;
  /** `occupied` renders a crossed-out locked cell. */
  status?: "available" | "occupied";
  /** Optional tier id resolved against `tiers`. */
  tier?: string;
  /** Per-seat price that overrides the tier price. */
  price?: string;
  /** Optional note surfaced in the tooltip / aria-label (exit row, bassinet…). */
  note?: string;
}

export interface SeatMapProps {
  /** Column letters, `|` marks an aisle — "ABC|DEF" (3-3) or "AC|DF" (2-2). */
  layout?: string;
  /** Number of seat rows to render. */
  rows?: number;
  /** First row number (1-based). */
  rowStart?: number;
  /** Seat overrides keyed by id; everything else renders as available. */
  seats?: SeatInfo[];
  tiers?: SeatTier[];
  /** Controlled selection. Pass `null` for none. */
  selected?: string | null;
  /** Uncontrolled initial selection. */
  defaultSelected?: string | null;
  /** `left` keeps row numbers in a gutter, `aisle` centres them mid-cabin. */
  rowLabels?: "left" | "aisle";
  legend?: boolean;
  summary?: boolean;
  title?: string;
  subtitle?: string;
  disabled?: boolean;
  className?: string;
  onSelect?: (seatId: string | null, seat: SeatInfo | null) => void;
}

const TONES: Record<SeatTone, { cell: string; dot: string }> = {
  amber: {
    cell: "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
    dot: "bg-amber-300 dark:bg-amber-700",
  },
  emerald: {
    cell: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
    dot: "bg-emerald-300 dark:bg-emerald-700",
  },
  indigo: {
    cell: "border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300",
    dot: "bg-indigo-300 dark:bg-indigo-700",
  },
  rose: {
    cell: "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300",
    dot: "bg-rose-300 dark:bg-rose-700",
  },
  zinc: {
    cell: "border-zinc-200 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400",
    dot: "bg-zinc-200 dark:bg-zinc-700",
  },
};

const parseLayout = (layout: string): string[][] =>
  layout
    .split("|")
    .map((group) => group.replace(/[^A-Za-z0-9]/g, "").split(""))
    .filter((group) => group.length > 0);

export const SeatMap: React.FC<SeatMapProps> = ({
  layout = "ABC|DEF",
  rows = 10,
  rowStart = 1,
  seats = [],
  tiers = [],
  selected,
  defaultSelected = null,
  rowLabels = "left",
  legend = true,
  summary = true,
  title,
  subtitle,
  disabled = false,
  className = "",
  onSelect,
}) => {
  const groups = parseLayout(layout);
  const showLabelInAisle = rowLabels === "aisle" && groups.length === 2;
  const lookup = new Map(seats.map((seat) => [seat.id, seat]));
  const tierMap = new Map(tiers.map((tier) => [tier.id, tier]));

  const [internal, setInternal] = React.useState<string | null>(defaultSelected);
  const active = selected === undefined ? internal : selected;

  const pick = (id: string, info: SeatInfo) => {
    if (disabled || info.status === "occupied") return;
    const next = active === id ? null : id;
    if (selected === undefined) setInternal(next);
    onSelect?.(next, next ? info : null);
  };

  const columns: string[] = [];
  if (!showLabelInAisle) columns.push("1.5rem");
  groups.forEach((group, index) => {
    if (index > 0) columns.push(showLabelInAisle ? "1.9rem" : "1.1rem");
    group.forEach(() => columns.push("minmax(0, 1fr)"));
  });
  const template = columns.join(" ");

  const rowNumbers = Array.from({ length: Math.max(0, rows) }, (_, i) => rowStart + i);
  const activeSeat = active ? lookup.get(active) ?? { id: active } : null;
  const activeTier = activeSeat?.tier ? tierMap.get(activeSeat.tier) : undefined;
  const activePrice = activeSeat?.price ?? activeTier?.price;

  const renderSeat = (id: string) => {
    const info = lookup.get(id) ?? { id };
    const tier = info.tier ? tierMap.get(info.tier) : undefined;
    const price = info.price ?? tier?.price;
    const occupied = info.status === "occupied";
    const isActive = active === id;
    const tone = TONES[tier?.tone ?? "zinc"];
    const letter = id.replace(/^\d+/, "");
    const state = occupied ? "occupied" : isActive ? "selected" : "available";

    return (
      <button
        key={id}
        type="button"
        data-seat-id={id}
        data-seat-status={state}
        data-seat-tier={info.tier ?? ""}
        aria-pressed={isActive}
        aria-label={`Seat ${id}${price && !occupied ? `, ${price}` : ""}${occupied ? ", unavailable" : ""}${
          info.note ? `, ${info.note}` : ""
        }`}
        disabled={disabled || occupied}
        onClick={() => pick(id, info)}
        className={`flex h-10 flex-col items-center justify-center gap-0.5 rounded-md border text-[10px] font-medium leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed ${
          occupied
            ? "border-transparent bg-zinc-100 text-zinc-300 dark:bg-zinc-800 dark:text-zinc-600"
            : isActive
              ? "border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-500"
              : `${tone.cell} hover:border-zinc-300 dark:hover:border-zinc-500`
        }`}
      >
        {occupied ? (
          <UiIcon name="x" size={12} />
        ) : isActive ? (
          <UiIcon name="check" size={13} />
        ) : (
          <span className="text-[9px] uppercase opacity-60">{letter}</span>
        )}
        {price && !occupied && !isActive ? <span className="text-[9px] opacity-80">{price}</span> : null}
      </button>
    );
  };

  return (
    <div
      data-seat-map
      className={`w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      {(title || subtitle) && (
        <div className="mb-3">
          {title ? (
            <p className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{title}</p>
          ) : null}
          {subtitle ? (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">{subtitle}</p>
          ) : null}
        </div>
      )}

      <div className="mb-1.5 grid items-end gap-x-1" style={{ gridTemplateColumns: template }}>
        {!showLabelInAisle && <span aria-hidden="true" />}
        {groups.map((group, index) => (
          <React.Fragment key={`h${index}`}>
            {index > 0 && <span aria-hidden="true" />}
            {group.map((letter) => (
              <span
                key={letter}
                className="text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500"
              >
                {letter}
              </span>
            ))}
          </React.Fragment>
        ))}
      </div>

      <div className="grid gap-x-1 gap-y-1.5" style={{ gridTemplateColumns: template }} role="group" aria-label="Cabin seat map">
        {rowNumbers.map((row) => (
          <React.Fragment key={`r${row}`}>
            {!showLabelInAisle && (
              <span
                className="flex h-10 items-center justify-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500"
                data-seat-row={row}
              >
                {row}
              </span>
            )}
            {groups.map((group, index) => (
              <React.Fragment key={`r${row}g${index}`}>
                {index > 0 &&
                  (showLabelInAisle ? (
                    <span className="flex h-10 items-center justify-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500" data-seat-row={row}>
                      {row}
                    </span>
                  ) : (
                    <span aria-hidden="true" />
                  ))}
                {group.map((letter) => renderSeat(`${row}${letter}`))}
              </React.Fragment>
            ))}
          </React.Fragment>
        ))}
      </div>

      {legend && (tiers.length > 0 || seats.some((seat) => seat.status === "occupied")) && (
        <div
          data-seat-legend
          className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800"
        >
          {tiers.map((tier) => (
            <span key={tier.id} className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
              <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${TONES[tier.tone ?? "zinc"].dot}`} />
              {tier.label}
              {tier.price ? <span className="tabular-nums text-zinc-400 dark:text-zinc-500">{tier.price}</span> : null}
            </span>
          ))}
          {seats.some((seat) => seat.status === "occupied") && (
            <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
              <span
                aria-hidden="true"
                className="flex h-2.5 w-2.5 items-center justify-center rounded-sm bg-zinc-200 text-[7px] text-zinc-400 dark:bg-zinc-700"
              >
                ×
              </span>
              Unavailable
            </span>
          )}
        </div>
      )}

      {summary && (
        <div
          data-seat-summary
          className="mt-3 flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-[12px] dark:bg-zinc-900"
        >
          {activeSeat ? (
            <>
              <span className="text-zinc-600 dark:text-zinc-300">
                Seat <span className="font-semibold text-zinc-900 dark:text-zinc-50">{activeSeat.id}</span>
                {activeTier ? ` · ${activeTier.label}` : ""}
              </span>
              <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">{activePrice ?? "Included"}</span>
            </>
          ) : (
            <span className="text-zinc-400 dark:text-zinc-500">Tap a seat to select it</span>
          )}
        </div>
      )}
    </div>
  );
};

export default SeatMap;
