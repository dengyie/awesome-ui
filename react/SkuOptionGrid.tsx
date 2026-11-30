import React from "react";
import { UiIcon } from "./UiIcon";

export interface SkuOption {
  value: string;
  label: string;
  /** Swatch colour (used by the `swatch` layout). */
  color?: string;
  /** Thumbnail URL (used by the `card` layout). */
  image?: string;
  /** Secondary caption under the label, e.g. "In stock" / fabric info. */
  hint?: string;
  /** Sold-out / unavailable combination. */
  disabled?: boolean;
}

export interface SkuGroup {
  key: string;
  label: string;
  options: SkuOption[];
  /** `swatch` = colour dots, `chip` = pill buttons (default), `card` = image tiles. */
  layout?: "swatch" | "chip" | "card";
  /** Required groups gate the CTA until a value is chosen. */
  required?: boolean;
}

export interface SkuOptionGridProps {
  groups: SkuGroup[];
  /** Selected value per group key. */
  value?: Record<string, string>;
  quantity?: number;
  minQuantity?: number;
  maxQuantity?: number;
  price?: string;
  ctaLabel?: string;
  showQuantity?: boolean;
  disabled?: boolean;
  className?: string;
  onSelect?: (key: string, option: SkuOption, values: Record<string, string>) => void;
  onQuantityChange?: (quantity: number) => void;
  onAdd?: (payload: { values: Record<string, string>; quantity: number }) => void;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const SkuOptionGrid: React.FC<SkuOptionGridProps> = ({
  groups,
  value = {},
  quantity = 1,
  minQuantity = 1,
  maxQuantity = 99,
  price,
  ctaLabel = "Add to cart",
  showQuantity = true,
  disabled = false,
  className = "",
  onSelect,
  onQuantityChange,
  onAdd,
}) => {
  const missing = groups.filter((group) => group.required !== false && !value[group.key]);
  const ready = missing.length === 0 && !disabled;
  const qty = clamp(Number.isFinite(quantity) ? quantity : minQuantity, minQuantity, maxQuantity);

  const select = (group: SkuGroup, option: SkuOption) => {
    if (disabled || option.disabled) return;
    onSelect?.(group.key, option, { ...value, [group.key]: option.value });
  };

  const setQty = (next: number) => {
    if (disabled) return;
    const bounded = clamp(next, minQuantity, maxQuantity);
    if (bounded !== qty) onQuantityChange?.(bounded);
  };

  return (
    <div
      data-sku-grid
      className={`space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      {groups.map((group) => {
        const layout = group.layout ?? "chip";
        const chosen = group.options.find((option) => option.value === value[group.key]);
        return (
          <div key={group.key} role="group" aria-label={group.label} data-sku-group={group.key}>
            <div className="mb-2 flex items-baseline gap-1.5">
              <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{group.label}:</span>
              {chosen ? (
                <span data-sku-chosen className="text-[13px] text-zinc-600 dark:text-zinc-400">
                  {chosen.label}
                </span>
              ) : (
                <span data-sku-placeholder className="text-[13px] text-zinc-400 dark:text-zinc-500">
                  Please select
                </span>
              )}
            </div>
            <div className={layout === "card" ? "grid grid-cols-3 gap-2" : "flex flex-wrap gap-2"}>
              {group.options.map((option) => {
                const active = option.value === value[group.key];
                const inert = disabled || Boolean(option.disabled);
                const base =
                  "relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed";
                return (
                  <button
                    key={option.value}
                    type="button"
                    data-sku-option={option.value}
                    data-sku-selected={active ? "true" : "false"}
                    data-sku-layout={layout}
                    aria-pressed={active ? "true" : "false"}
                    disabled={inert}
                    onClick={() => select(group, option)}
                    className={`${base} ${
                      layout === "swatch"
                        ? `h-9 w-9 rounded-full border-2 ${active ? "border-indigo-600 ring-2 ring-indigo-100 dark:ring-indigo-950" : "border-zinc-200 dark:border-zinc-700"} ${inert ? "opacity-40" : ""}`
                        : layout === "card"
                          ? `flex flex-col items-center gap-1 rounded-lg border p-1.5 ${active ? "border-indigo-600 ring-1 ring-indigo-200 dark:ring-indigo-900" : "border-zinc-200 dark:border-zinc-700"} ${inert ? "opacity-40" : ""}`
                          : `rounded-full border px-3 py-1.5 text-[13px] ${active ? "border-indigo-600 bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300" : "border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"} ${inert ? "opacity-40" : ""}`
                    }`}
                  >
                    {layout === "swatch" && (
                      <span
                        aria-hidden="true"
                        className="block h-full w-full rounded-full border border-black/10"
                        style={{ backgroundColor: option.color ?? "#d4d4d8" }}
                      />
                    )}
                    {layout === "card" && (
                      option.image ? (
                        <img
                          src={option.image}
                          alt=""
                          className="h-14 w-full rounded-md object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-14 w-full items-center justify-center rounded-md bg-zinc-100 text-zinc-400 dark:bg-zinc-800">
                          <UiIcon name="image" size={18} />
                        </span>
                      )
                    )}
                    <span className={layout === "swatch" ? "sr-only" : layout === "card" ? "w-full truncate text-center text-[11px] text-zinc-700 dark:text-zinc-300" : ""}>
                      {option.label}
                    </span>
                    {layout === "card" && (
                      <span className="text-[10px] text-zinc-400">
                        {option.disabled ? "Sold out" : option.hint ?? ""}
                      </span>
                    )}
                    {layout !== "card" && option.disabled && (
                      <span className="sr-only">Sold out</span>
                    )}
                    {active && layout === "swatch" && (
                      <UiIcon name="check" size={14} className="absolute inset-0 m-auto text-white drop-shadow" />
                    )}
                  </button>
                );
              })}
            </div>
            {layout !== "card" && group.options.some((option) => option.disabled) && (
              <p className="mt-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">Sold-out options are disabled.</p>
            )}
          </div>
        );
      })}

      {showQuantity && (
        <div className="flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <span className="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">Quantity</span>
          <div
            data-sku-quantity
            className="inline-flex items-center overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700"
          >
            <button
              type="button"
              data-sku-qty-dec
              aria-label="Decrease quantity"
              disabled={disabled || qty <= minQuantity}
              onClick={() => setQty(qty - 1)}
              className="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <UiIcon name="minus" size={14} />
            </button>
            <span
              data-sku-qty
              role="status"
              className="min-w-9 border-x border-zinc-200 px-2 py-1.5 text-center font-mono text-[13px] text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
            >
              {qty}
            </span>
            <button
              type="button"
              data-sku-qty-inc
              aria-label="Increase quantity"
              disabled={disabled || qty >= maxQuantity}
              onClick={() => setQty(qty + 1)}
              className="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <UiIcon name="plus" size={14} />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        data-sku-cta
        disabled={!ready}
        onClick={() => ready && onAdd?.({ values: value, quantity: qty })}
        className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
      >
        {ctaLabel}
        {price ? ` · ${price}` : ""}
      </button>
      {missing.length > 0 && (
        <p data-sku-hint className="text-center text-[11px] text-zinc-400 dark:text-zinc-500">
          Select {missing.map((group) => group.label.toLowerCase()).join(" & ")} to continue
        </p>
      )}
    </div>
  );
};

export default SkuOptionGrid;
