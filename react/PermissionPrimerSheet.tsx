/**
 * PermissionPrimerSheet - Pre-permission primer shown *before* the OS prompt:
 * hero illustration, benefit bullets, primary Allow capsule plus an outlined
 * "Not now" escape hatch and an optional "Don't ask again" checkbox.
 *
 * Primer-first flows lift opt-in rates because a refusal here is not sticky
 * at the OS level. Distinct from PermissionDeniedState (post-denial recovery)
 * and PermissionMatrix (role/scope table).
 */
import React, { useEffect, useState } from "react";
import { UiIcon, type UiIconName } from "./UiIcon";

export type PermissionPrimerTone = "indigo" | "emerald" | "amber" | "rose";

export interface PermissionPrimerSheetProps {
  open?: boolean;
  /** Permission being requested, e.g. "Location", "Notifications", "Camera". */
  permission?: string;
  title?: string;
  description?: string;
  /** Benefit bullets rendered above the buttons. */
  benefits?: string[];
  /** Lucide-ish icon rendered inside the hero disc. */
  icon?: UiIconName;
  /** Emoji/illustration override for the hero disc (wins over `icon`). */
  hero?: React.ReactNode;
  tone?: PermissionPrimerTone;
  /** `sheet` docks to the bottom edge, `centered` floats as a dialog. */
  variant?: "sheet" | "centered";
  allowLabel?: string;
  dismissLabel?: string;
  /** Renders the "Don't ask again" checkbox (UNIQLO pattern). */
  showDontAskAgain?: boolean;
  dontAskAgain?: boolean;
  footnote?: string;
  className?: string;
  onAllow?: (dontAskAgain: boolean) => void;
  onDismiss?: (dontAskAgain: boolean) => void;
  onDontAskAgainChange?: (checked: boolean) => void;
}

const TONES: Record<PermissionPrimerTone, { disc: string; solid: string }> = {
  indigo: { disc: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300", solid: "bg-indigo-600 hover:bg-indigo-500 focus-visible:ring-indigo-400" },
  emerald: { disc: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300", solid: "bg-emerald-600 hover:bg-emerald-500 focus-visible:ring-emerald-400" },
  amber: { disc: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300", solid: "bg-amber-500 hover:bg-amber-400 focus-visible:ring-amber-300" },
  rose: { disc: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300", solid: "bg-rose-600 hover:bg-rose-500 focus-visible:ring-rose-400" },
};

export const PermissionPrimerSheet: React.FC<PermissionPrimerSheetProps> = ({
  open = true,
  permission = "Notifications",
  title,
  description,
  benefits = [],
  icon = "bell",
  hero,
  tone = "indigo",
  variant = "sheet",
  allowLabel = "Allow",
  dismissLabel = "Not now",
  showDontAskAgain = false,
  dontAskAgain,
  footnote = "You can change this any time in Settings.",
  className = "",
  onAllow,
  onDismiss,
  onDontAskAgainChange,
}) => {
  const [remember, setRemember] = useState(Boolean(dontAskAgain));
  useEffect(() => {
    if (dontAskAgain !== undefined) setRemember(dontAskAgain);
  }, [dontAskAgain]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onDismiss?.(remember);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, remember, onDismiss]);

  if (!open) return null;

  const palette = TONES[tone] ?? TONES.indigo;
  const heading = title ?? `Allow ${permission}?`;
  const body =
    description ??
    `We only use ${String(permission).toLowerCase()} while you are using the app, and never share it with third parties.`;

  const toggle = (checked: boolean) => {
    setRemember(checked);
    onDontAskAgainChange?.(checked);
  };

  return (
    <div
      data-primer-sheet
      data-primer-variant={variant}
      data-primer-permission={permission}
      className={`fixed inset-0 z-50 flex ${
        variant === "centered" ? "items-center justify-center p-4" : "items-end justify-center sm:items-center sm:p-4"
      } ${className}`}
    >
      <button
        type="button"
        aria-label="Dismiss"
        data-primer-scrim
        onClick={() => onDismiss?.(remember)}
        className="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="primer-title"
        className={`relative w-full max-w-sm bg-white text-center shadow-xl dark:bg-zinc-900 ${
          variant === "centered" ? "rounded-2xl p-6" : "rounded-t-3xl p-6 sm:rounded-3xl"
        }`}
      >
        {variant === "sheet" && (
          <span aria-hidden="true" className="mx-auto mb-4 block h-1 w-9 rounded-full bg-zinc-200 dark:bg-zinc-700" />
        )}
        <div
          data-primer-hero
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${palette.disc}`}
        >
          {hero ?? <UiIcon name={icon} size={30} />}
        </div>
        <h3 id="primer-title" data-primer-title className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
          {heading}
        </h3>
        <p data-primer-description className="mx-auto mt-1.5 max-w-[19rem] text-[13px] leading-5 text-zinc-500 dark:text-zinc-400">
          {body}
        </p>

        {benefits.length > 0 && (
          <ul data-primer-benefits className="mx-auto mt-4 space-y-2 text-left">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-2 text-[13px] leading-5 text-zinc-600 dark:text-zinc-300">
                <UiIcon name="check-circle" size={16} className="mt-0.5 shrink-0 text-emerald-500" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        )}

        {showDontAskAgain && (
          <label
            data-primer-checkbox-row
            className="mt-4 flex cursor-pointer items-center justify-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400"
          >
            <input
              type="checkbox"
              data-primer-checkbox
              checked={remember}
              onChange={(event) => toggle(event.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-600 dark:bg-zinc-800"
            />
            Don&rsquo;t ask again
          </label>
        )}

        <div className="mt-5 space-y-2">
          <button
            type="button"
            data-primer-allow
            onClick={() => onAllow?.(remember)}
            className={`w-full rounded-full px-4 py-3 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${palette.solid}`}
          >
            {allowLabel}
          </button>
          <button
            type="button"
            data-primer-dismiss
            onClick={() => onDismiss?.(remember)}
            className="w-full rounded-full border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {dismissLabel}
          </button>
        </div>

        {footnote && (
          <p data-primer-footnote className="mt-3 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">
            {footnote}
          </p>
        )}
      </div>
    </div>
  );
};

export default PermissionPrimerSheet;
