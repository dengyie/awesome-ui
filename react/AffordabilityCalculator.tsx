import React, { useEffect, useMemo, useState } from "react";
import { UiIcon } from "./UiIcon";

export interface AffordabilityEstimate {
  maxHomePrice: number;
  maxPayment: number;
  loanAmount: number;
  downPayment: number;
  downPercent: number;
}

export interface AffordabilityCalculatorProps {
  /** Card heading; defaults to "Home affordability". */
  title?: string;
  /** Editable down payment amount. */
  downPayment?: number;
  /** Gross annual household income used for the DTI estimate. */
  annualIncome?: number;
  /** Recurring monthly debt obligations (car loans, cards, …). */
  monthlyDebt?: number;
  /** Annual interest rate in percent, e.g. 6.5. */
  interestRate?: number;
  termYears?: number;
  /** Debt-to-income ceiling, e.g. 0.36. */
  dtiRatio?: number;
  currency?: string;
  disclaimer?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  className?: string;
  onChange?: (downPayment: number, estimate: AffordabilityEstimate) => void;
  onEdit?: () => void;
  onPrimary?: (estimate: AffordabilityEstimate) => void;
  onSecondary?: (estimate: AffordabilityEstimate) => void;
}

export const computeAffordability = ({
  downPayment,
  annualIncome,
  monthlyDebt,
  interestRate,
  termYears,
  dtiRatio,
}: {
  downPayment: number;
  annualIncome: number;
  monthlyDebt: number;
  interestRate: number;
  termYears: number;
  dtiRatio: number;
}): AffordabilityEstimate => {
  const down = Math.max(0, Number.isFinite(downPayment) ? downPayment : 0);
  const income = Math.max(0, Number.isFinite(annualIncome) ? annualIncome : 0);
  const debt = Math.max(0, Number.isFinite(monthlyDebt) ? monthlyDebt : 0);
  const months = Math.max(1, Math.round(termYears * 12));
  const monthlyRate = Math.max(0, interestRate) / 1200;
  const maxPayment = Math.max(0, (income / 12) * dtiRatio - debt);
  const loanAmount =
    monthlyRate === 0
      ? maxPayment * months
      : (maxPayment * (1 - Math.pow(1 + monthlyRate, -months))) / monthlyRate;
  const maxHomePrice = down + loanAmount;
  return {
    maxHomePrice: Math.round(maxHomePrice),
    maxPayment: Math.round(maxPayment),
    loanAmount: Math.round(loanAmount),
    downPayment: Math.round(down),
    downPercent: maxHomePrice > 0 ? Math.round((down / maxHomePrice) * 100) : 0,
  };
};

const formatMoney = (value: number, currency: string): string => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
};

/**
 * AffordabilityCalculator - down-payment input plus a live DTI-based estimate
 * of the maximum home price and monthly payment a buyer can afford.
 */
export const AffordabilityCalculator: React.FC<AffordabilityCalculatorProps> = ({
  title = "Home affordability",
  downPayment = 100000,
  annualIncome = 120000,
  monthlyDebt = 500,
  interestRate = 6.5,
  termYears = 30,
  dtiRatio = 0.36,
  currency = "USD",
  disclaimer = "Estimates only. A lender will verify income, credit and assets.",
  primaryLabel = "Get pre-qualified",
  secondaryLabel = "Save preferences",
  className = "",
  onChange,
  onEdit,
  onPrimary,
  onSecondary,
}) => {
  const [down, setDown] = useState<number>(downPayment);

  useEffect(() => {
    setDown(downPayment);
  }, [downPayment]);

  const estimate = useMemo(
    () =>
      computeAffordability({
        downPayment: down,
        annualIncome,
        monthlyDebt,
        interestRate,
        termYears,
        dtiRatio,
      }),
    [down, annualIncome, monthlyDebt, interestRate, termYears, dtiRatio]
  );

  const rows = [
    { key: "max-home-price", label: "Max home price", value: formatMoney(estimate.maxHomePrice, currency), strong: true },
    { key: "max-payment", label: "Max monthly payment", value: `${formatMoney(estimate.maxPayment, currency)}/mo` },
    { key: "loan-amount", label: "Estimated loan", value: formatMoney(estimate.loanAmount, currency) },
    {
      key: "down-percent",
      label: "Down payment",
      value: `${formatMoney(estimate.downPayment, currency)} · ${estimate.downPercent}%`,
    },
  ];

  const handleDown = (raw: string) => {
    const next = Math.max(0, Number(raw.replace(/[^\d.]/g, "")) || 0);
    setDown(next);
    onChange?.(
      next,
      computeAffordability({
        downPayment: next,
        annualIncome,
        monthlyDebt,
        interestRate,
        termYears,
        dtiRatio,
      })
    );
  };

  return (
    <section
      data-affordability
      className={`rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 data-affordability-title className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {title}
          </h3>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            Based on your income, debts and {interestRate}% rate over {termYears} years
          </p>
        </div>
        <button
          type="button"
          data-affordability-edit
          onClick={() => onEdit?.()}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <UiIcon name="sliders" size={12} />
          Edit
        </button>
      </header>

      <label className="mt-4 block">
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Down payment</span>
        <span className="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900">
          <span aria-hidden="true" className="text-[13px] font-semibold text-zinc-400 dark:text-zinc-500">
            {currency === "USD" ? "$" : currency}
          </span>
          <input
            data-affordability-input
            type="text"
            inputMode="numeric"
            value={down.toLocaleString("en-US")}
            onChange={(event) => handleDown(event.target.value)}
            aria-label="Down payment"
            className="w-full bg-transparent text-[15px] font-semibold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50"
          />
        </span>
      </label>

      <div className="mt-4 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3.5 py-1 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div className="flex items-center justify-between py-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            What you could afford
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
            <UiIcon name="trending-up" size={10} />
            {Math.round(dtiRatio * 100)}% DTI
          </span>
        </div>
        <dl data-affordability-results className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((row) => (
            <div key={row.key} data-affordability-row={row.key} className="flex items-baseline justify-between gap-3 py-2">
              <dt className="text-[12px] text-zinc-500 dark:text-zinc-400">{row.label}</dt>
              <dd
                className={`text-right tabular-nums ${
                  row.strong
                    ? "text-[15px] font-bold text-zinc-900 dark:text-zinc-50"
                    : "text-[12px] font-semibold text-zinc-700 dark:text-zinc-200"
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <button
          type="button"
          data-affordability-primary
          onClick={() => onPrimary?.(estimate)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
        >
          {primaryLabel}
          <UiIcon name="arrow-right" size={14} />
        </button>
        <button
          type="button"
          data-affordability-secondary
          onClick={() => onSecondary?.(estimate)}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2.5 text-[13px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          {secondaryLabel}
        </button>
      </div>

      <p data-affordability-disclaimer className="mt-3 text-center text-[10px] leading-4 text-zinc-400 dark:text-zinc-500">
        {disclaimer}
      </p>
    </section>
  );
};

export default AffordabilityCalculator;