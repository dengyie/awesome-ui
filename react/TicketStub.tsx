import React from "react";
import { UiIcon } from "./UiIcon";

export type TicketTone = "indigo" | "slate" | "emerald" | "rose" | "amber";

export interface TicketField {
  label: string;
  value: string;
  /** Render the value in a mono face (seat, gate, confirmation codes). */
  mono?: boolean;
}

export interface TicketAction {
  label: string;
  variant?: "primary" | "ghost";
  onClick?: () => void;
}

export interface TicketStubProps {
  /** Headline, e.g. "JFK → SFO" or "General Admission". */
  title: string;
  /** Small caps label above the title, e.g. "BOARDING PASS". */
  eyebrow?: string;
  /** Carrier / venue name printed next to the logo dot. */
  brand?: string;
  /** Secondary line under the title, e.g. "DL 0363 · 20 JAN 2026". */
  subtitle?: string;
  /** 2–4 fact columns rendered on the coloured half. */
  meta?: TicketField[];
  /** Raw payload used to draw the deterministic code block (not a scannable QR). */
  code?: string;
  /** Caption printed under the code block, e.g. "CONFIRMATION #ABC123". */
  codeLabel?: string;
  /** Add a barcode strip under the code block. */
  barcode?: boolean;
  footnote?: string;
  tone?: TicketTone;
  /** Dashed perforation + punched notches between the two halves. */
  perforated?: boolean;
  actions?: TicketAction[];
  /** Fired for any action capsule without its own `onClick`. */
  onAction?: (label: string, index: number) => void;
  /** Page background colour used to punch the notches. */
  surfaceClassName?: string;
  className?: string;
  children?: React.ReactNode;
}

const TONES: Record<TicketTone, { top: string; accent: string }> = {
  indigo: { top: "from-indigo-600 via-indigo-700 to-slate-900", accent: "bg-indigo-600 hover:bg-indigo-500" },
  slate: { top: "from-slate-700 via-slate-800 to-zinc-900", accent: "bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900" },
  emerald: { top: "from-emerald-600 via-emerald-700 to-teal-900", accent: "bg-emerald-600 hover:bg-emerald-500" },
  rose: { top: "from-rose-600 via-rose-700 to-pink-900", accent: "bg-rose-600 hover:bg-rose-500" },
  amber: { top: "from-amber-500 via-orange-600 to-amber-800", accent: "bg-amber-600 hover:bg-amber-500" },
};

const hash = (value: string): number => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const isFinder = (row: number, col: number, size: number): boolean => {
  const inBox = (r0: number, c0: number) => {
    const r = row - r0;
    const c = col - c0;
    if (r < 0 || c < 0 || r > 6 || c > 6) return false;
    const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
    return ring === 3 || ring <= 1;
  };
  return inBox(0, 0) || inBox(0, size - 7) || inBox(size - 7, 0);
};

/** Deterministic pseudo-QR: decorative placeholder, not a scannable symbol. */
const qrCells = (seed: string, size = 21): boolean[] => {
  let state = hash(seed) || 0x9e3779b9;
  const cells: boolean[] = [];
  for (let i = 0; i < size * size; i += 1) {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    cells.push(((state >>> 0) & 1) === 1);
  }
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (isFinder(row, col, size)) cells[row * size + col] = true;
    }
  }
  return cells;
};

const Barcode: React.FC<{ seed: string }> = ({ seed }) => {
  let state = hash(seed) || 7;
  const bars = Array.from({ length: 44 }, () => {
    state = (state * 1103515245 + 12345) >>> 0;
    return 1 + (state % 3);
  });
  return (
    <div aria-hidden="true" className="mt-3 flex h-8 items-end gap-[1px] overflow-hidden">
      {bars.map((width, index) => (
        <span
          key={index}
          className="bg-zinc-900 dark:bg-zinc-200"
          style={{ width: `${width}px`, height: `${60 + ((index * 37) % 40)}%` }}
        />
      ))}
    </div>
  );
};

const CodeBlock: React.FC<{ seed: string; size?: number }> = ({ seed, size = 84 }) => {
  const cells = qrCells(seed);
  const dim = 21;
  const step = size / dim;
  return (
    <svg
      role="img"
      aria-label="Scannable code placeholder"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      className="shrink-0 rounded-lg bg-white p-1 ring-1 ring-zinc-200 dark:ring-zinc-700"
    >
      <rect width={size} height={size} fill="#ffffff" />
      {cells.map((on, index) =>
        on ? (
          <rect
            key={index}
            x={(index % dim) * step}
            y={Math.floor(index / dim) * step}
            width={step * 0.92}
            height={step * 0.92}
            rx={step * 0.18}
            fill="#18181b"
          />
        ) : null
      )}
    </svg>
  );
};

export const TicketStub: React.FC<TicketStubProps> = ({
  title,
  eyebrow = "Boarding pass",
  brand,
  subtitle,
  meta = [],
  code,
  codeLabel,
  barcode = false,
  footnote,
  tone = "indigo",
  perforated = true,
  actions = [],
  onAction,
  surfaceClassName = "bg-zinc-50 dark:bg-zinc-950",
  className = "",
  children,
}) => {
  const palette = TONES[tone] ?? TONES.indigo;
  const seed = code ?? `${brand ?? ""}${title}${subtitle ?? ""}`;

  return (
    <div data-ticket-stub className={`w-full max-w-sm ${className}`}>
      <div className="relative overflow-hidden rounded-3xl border border-zinc-200/60 shadow-sm dark:border-zinc-800">
        <div className={`relative bg-gradient-to-br ${palette.top} px-5 pb-6 pt-5 text-white`}>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-white/80" />
              {brand ? (
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">{brand}</span>
              ) : null}
            </span>
            <span
              data-ticket-eyebrow
              className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80"
            >
              {eyebrow}
            </span>
          </div>

          <p data-ticket-title className="mt-5 text-2xl font-semibold leading-tight tracking-tight">
            {title}
          </p>
          {subtitle ? (
            <p data-ticket-subtitle className="mt-1 text-[12px] text-white/70">
              {subtitle}
            </p>
          ) : null}

          {meta.length > 0 && (
            <dl
              data-ticket-meta
              className="mt-5 grid gap-4 border-t border-white/15 pt-4"
              style={{ gridTemplateColumns: `repeat(${Math.min(meta.length, 4)}, minmax(0, 1fr))` }}
            >
              {meta.map((field) => (
                <div key={field.label}>
                  <dt className="text-[9px] uppercase tracking-[0.14em] text-white/50">{field.label}</dt>
                  <dd
                    className={`mt-1 truncate text-sm font-semibold text-white ${
                      field.mono ? "font-mono tracking-tight" : ""
                    }`}
                  >
                    {field.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <div className="relative bg-white px-5 py-5 dark:bg-zinc-900">
          {perforated && (
            <>
              <span
                aria-hidden="true"
                className={`absolute -top-2.5 left-4 h-5 w-5 rounded-full ${surfaceClassName}`}
              />
              <span
                aria-hidden="true"
                className={`absolute -top-2.5 right-4 h-5 w-5 rounded-full ${surfaceClassName}`}
              />
              <span
                aria-hidden="true"
                className="absolute inset-x-8 top-0 border-t border-dashed border-zinc-200 dark:border-zinc-700"
              />
            </>
          )}

          <div className="flex items-center gap-4 pt-1">
            {code !== undefined || codeLabel ? <CodeBlock seed={seed} /> : null}
            <div className="min-w-0 flex-1">
              {codeLabel ? (
                <p data-ticket-code-label className="break-all font-mono text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">
                  {codeLabel}
                </p>
              ) : null}
              {children ? <div className="mt-2 text-[12px] text-zinc-600 dark:text-zinc-300">{children}</div> : null}
              {footnote ? (
                <p className="mt-2 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">{footnote}</p>
              ) : null}
            </div>
          </div>

          {barcode && <Barcode seed={seed} />}

          {actions.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {actions.map((action, index) => (
                <button
                  key={action.label}
                  type="button"
                  data-ticket-action={action.label}
                  onClick={() => {
                    action.onClick?.();
                    onAction?.(action.label, index);
                  }}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    action.variant === "ghost"
                      ? "border border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      : `text-white ${palette.accent}`
                  }`}
                >
                  {action.label}
                  {action.variant === "ghost" ? <UiIcon name="arrow-right" size={13} /> : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketStub;
