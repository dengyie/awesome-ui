import React from "react";

export interface WheelOption {
  value: string;
  label: string;
}

export interface WheelColumn {
  key: string;
  label?: string;
  options: WheelOption[];
}

export interface WheelPickerProps {
  columns?: WheelColumn[];
  /** Current value per column key; falls back to the first option of each column. */
  value?: Record<string, string>;
  title?: string;
  cancelText?: string;
  doneText?: string;
  onColumnChange?: (key: string, value: string, values: Record<string, string>) => void;
  onDone?: (values: Record<string, string>) => void;
  onCancel?: () => void;
  className?: string;
}

/** Rows rendered either side of the selected one; the selection is always centred. */
const WINDOW = 2;
const ROW = 32;

const resolveValues = (columns: WheelColumn[], value?: Record<string, string>) => {
  const next: Record<string, string> = {};
  columns.forEach((column) => {
    const current = value?.[column.key];
    const known = column.options.some((option) => option.value === current);
    next[column.key] = known ? String(current) : column.options[0]?.value ?? "";
  });
  return next;
};

export const WheelPicker: React.FC<WheelPickerProps> = ({
  columns = [],
  value,
  title,
  cancelText = "Cancel",
  doneText = "Done",
  onColumnChange,
  onDone,
  onCancel,
  className = "",
}) => {
  const values = resolveValues(columns, value);

  return (
    <div
      data-wheel-picker
      role="group"
      aria-label={title || "Picker"}
      className={`w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900 ${className}`}
    >
      <div className="flex items-center justify-between border-b border-zinc-100 px-3 py-2 dark:border-zinc-800">
        <button
          type="button"
          data-wheel-cancel
          onClick={() => onCancel?.()}
          className="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
        >
          {cancelText}
        </button>
        {title && (
          <span data-wheel-title className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
            {title}
          </span>
        )}
        <button
          type="button"
          data-wheel-done
          onClick={() => onDone?.(values)}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
        >
          {doneText}
        </button>
      </div>

      <div className="relative flex items-start justify-center gap-1 px-3 py-2">
        <span
          data-wheel-band
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-1/2 h-8 -translate-y-1/2 rounded-md border-y border-zinc-200 bg-zinc-50/80 dark:border-zinc-700 dark:bg-zinc-800/60"
        />
        {columns.map((column) => {
          const selectedIndex = Math.max(
            0,
            column.options.findIndex((option) => option.value === values[column.key])
          );
          const start = Math.max(0, selectedIndex - WINDOW);
          const end = Math.min(column.options.length, selectedIndex + WINDOW + 1);
          const visible = column.options.slice(start, end);

          return (
            <div
              key={column.key}
              data-wheel-column={column.key}
              role="listbox"
              aria-label={column.label || column.key}
              className="relative z-[1] flex w-20 shrink-0 flex-col justify-center"
              style={{ height: `${(WINDOW * 2 + 1) * ROW}px` }}
            >
              {visible.map((option, offset) => {
                const index = start + offset;
                const distance = Math.abs(index - selectedIndex);
                const active = distance === 0;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={active ? "true" : "false"}
                    data-wheel-option={option.value}
                    data-wheel-selected={active ? "true" : "false"}
                    onClick={() => {
                      if (active) return;
                      const next = { ...values, [column.key]: option.value };
                      onColumnChange?.(column.key, option.value, next);
                    }}
                    style={{
                      height: `${ROW}px`,
                      opacity: active ? 1 : distance === 1 ? 0.55 : 0.3,
                    }}
                    className={`w-full truncate rounded-md px-1 text-center text-[13px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
                      active
                        ? "font-semibold text-zinc-900 dark:text-zinc-100"
                        : "font-normal text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {columns.some((column) => column.label) && (
        <div className="flex justify-center gap-1 px-3 pb-3">
          {columns.map((column) => (
            <span
              key={column.key}
              data-wheel-column-label={column.key}
              className="w-20 shrink-0 truncate text-center text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500"
            >
              {column.label || ""}
            </span>
          ))}
        </div>
      )}

      <span data-wheel-value aria-hidden="true" className="sr-only">
        {columns.map((column) => `${column.key}:${values[column.key]}`).join(" ")}
      </span>
    </div>
  );
};

export default WheelPicker;
