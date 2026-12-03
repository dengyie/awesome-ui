import React, { useEffect, useMemo, useState } from "react";
import { UiIcon } from "./UiIcon";

export interface SwapToken {
  symbol: string;
  name?: string;
}

export interface SwapSource {
  id: string;
  label: string;
  checked?: boolean;
}

export interface TokenSwapPanelProps {
  fromToken?: SwapToken;
  toToken?: SwapToken;
  /** How many `toToken` one `fromToken` buys. */
  rate?: number;
  /** Percentage fee taken from the output, e.g. 0.1. */
  feePercent?: number;
  fromAmount?: number;
  /** Balance shown under the pay input. */
  balance?: number;
  sources?: SwapSource[];
  title?: string;
  ctaLabel?: string;
  className?: string;
  onChange?: (fromAmount: number, toAmount: number) => void;
  onSelectToken?: (side: "from" | "to") => void;
  onSwap?: () => void;
  onSubmit?: (payload: { fromAmount: number; toAmount: number; rate: number }) => void;
  onSourceChange?: (id: string, checked: boolean) => void;
}

const formatAmount = (value: number, maxDigits = 6): string =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US", { maximumFractionDigits: maxDigits })
    : "0";

/**
 * TokenSwapPanel - pay/receive token rows with amount inputs, flip control,
 * live conversion at the quoted rate, fee rows and a review CTA.
 */
export const TokenSwapPanel: React.FC<TokenSwapPanelProps> = ({
  fromToken = { symbol: "ETH", name: "Ethereum" },
  toToken = { symbol: "USDC", name: "USD Coin" },
  rate = 3245.5,
  feePercent = 0.1,
  fromAmount = 0,
  balance,
  sources = [],
  title = "Swap",
  ctaLabel = "Review swap",
  className = "",
  onChange,
  onSelectToken,
  onSwap,
  onSubmit,
  onSourceChange,
}) => {
  const [amount, setAmount] = useState<number>(fromAmount);

  useEffect(() => {
    setAmount(fromAmount);
  }, [fromAmount]);

  const toAmount = useMemo(
    () => Math.max(0, amount * Math.max(0, rate) * (1 - Math.max(0, feePercent) / 100)),
    [amount, rate, feePercent]
  );

  const feeAmount = Math.max(0, amount * Math.max(0, rate)) * (Math.max(0, feePercent) / 100);

  const handleAmount = (raw: string) => {
    const next = Math.max(0, Number(raw.replace(/[^\d.]/g, "")) || 0);
    setAmount(next);
    onChange?.(next, Math.max(0, next * Math.max(0, rate) * (1 - Math.max(0, feePercent) / 100)));
  };

  const tokenButton = (side: "from" | "to", token: SwapToken) => (
    <button
      type="button"
      data-swap-token={side}
      onClick={() => onSelectToken?.(side)}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      aria-label={`Change ${side === "from" ? "pay" : "receive"} token, ${token.symbol}`}
    >
      <span
        aria-hidden="true"
        className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white"
      >
        {token.symbol.slice(0, 1)}
      </span>
      {token.symbol}
      <UiIcon name="chevron-down" size={12} />
    </button>
  );

  return (
    <section
      data-token-swap
      className={`rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex items-center justify-between">
        <h3 data-swap-title className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {title}
        </h3>
        <span
          data-swap-fee-badge
          className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium tabular-nums text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
        >
          {feePercent}% fee
        </span>
      </header>

      <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You pay</span>
          {typeof balance === "number" ? (
            <span data-swap-balance className="text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">
              Balance {formatAmount(balance, 2)} {fromToken.symbol}
            </span>
          ) : null}
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <input
            data-swap-input="from"
            type="text"
            inputMode="decimal"
            value={amount ? String(amount) : ""}
            placeholder="0.00"
            onChange={(event) => handleAmount(event.target.value)}
            aria-label={`Amount of ${fromToken.symbol} to pay`}
            className="min-w-0 flex-1 bg-transparent text-2xl font-bold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-300 dark:text-zinc-50 dark:placeholder:text-zinc-700"
          />
          {tokenButton("from", fromToken)}
        </div>
        {fromToken.name ? (
          <p className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">{fromToken.name}</p>
        ) : null}
      </div>

      <div className="relative flex justify-center">
        <button
          type="button"
          data-swap-flip
          onClick={() => onSwap?.()}
          className="absolute -top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
          aria-label="Flip swap direction"
        >
          <UiIcon name="arrow-down" size={14} />
        </button>
      </div>

      <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You receive</span>
        <div className="mt-1.5 flex items-center gap-2">
          <output
            data-swap-output
            className="min-w-0 flex-1 truncate text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50"
          >
            {amount ? formatAmount(toAmount) : "0.00"}
          </output>
          {tokenButton("to", toToken)}
        </div>
        {toToken.name ? (
          <p className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">{toToken.name}</p>
        ) : null}
      </div>

      {sources.length ? (
        <div data-swap-sources className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">Pay from</span>
          {sources.map((source) => {
            const checked = Boolean(source.checked);
            return (
              <button
                key={source.id}
                type="button"
                data-swap-source={source.id}
                aria-pressed={checked}
                onClick={() => onSourceChange?.(source.id, !checked)}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium transition-colors ${
                  checked
                    ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400/60 dark:bg-blue-950/40 dark:text-blue-300"
                    : "border-zinc-200 text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-3 w-3 items-center justify-center rounded-[3px] border ${
                    checked ? "border-blue-500 bg-blue-500 text-white" : "border-zinc-300 dark:border-zinc-600"
                  }`}
                >
                  {checked ? <UiIcon name="check" size={9} /> : null}
                </span>
                {source.label}
              </button>
            );
          })}
        </div>
      ) : null}

      <dl className="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
        <div className="flex items-center justify-between">
          <dt className="text-[11px] text-zinc-500 dark:text-zinc-400">Rate</dt>
          <dd data-swap-rate className="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">
            1 {fromToken.symbol} = {formatAmount(rate, 2)} {toToken.symbol}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-[11px] text-zinc-500 dark:text-zinc-400">Fee ({feePercent}%)</dt>
          <dd data-swap-fee className="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">
            {formatAmount(feeAmount, 4)} {toToken.symbol}
          </dd>
        </div>
      </dl>

      <button
        type="button"
        data-swap-submit
        onClick={() => onSubmit?.({ fromAmount: amount, toAmount, rate })}
        className="mt-3 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
      >
        {ctaLabel}
      </button>
    </section>
  );
};

export default TokenSwapPanel;