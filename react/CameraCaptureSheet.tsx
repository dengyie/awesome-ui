/**
 * CameraCaptureSheet - Full-bleed dark capture overlay: top control row
 * (close / flash / filters / auto), a viewfinder with a document edge frame,
 * mode chips and a concentric double-ring shutter with gallery thumb.
 *
 * Presentational only: it never touches getUserMedia, so it can drop straight
 * into a design system preview or wrap a real <video> element via `children`.
 */
import React, { useEffect } from "react";
import { UiIcon, type UiIconName } from "./UiIcon";

export interface CameraCaptureMode {
  id: string;
  label: string;
  icon?: UiIconName;
}

export interface CameraCaptureSheetProps {
  open?: boolean;
  title?: string;
  /** Mode chips rendered above the shutter; defaults to Scan / Photo / Video. */
  modes?: CameraCaptureMode[];
  mode?: string;
  flash?: "off" | "on" | "auto";
  /** Shows the blue document edge brackets + "Auto" toggle state. */
  autoDetect?: boolean;
  hint?: string;
  /** Thumbnail of the most recent capture (gallery shortcut). */
  galleryImage?: string;
  className?: string;
  /** Live camera preview; falls back to a dark gradient placeholder. */
  children?: React.ReactNode;
  onClose?: () => void;
  onFlashToggle?: (next: "off" | "on" | "auto") => void;
  onFilter?: () => void;
  onAutoToggle?: (next: boolean) => void;
  onModeChange?: (id: string) => void;
  onCapture?: () => void;
  onGallery?: () => void;
}

const DEFAULT_MODES: CameraCaptureMode[] = [
  { id: "scan", label: "Scan", icon: "image" },
  { id: "photo", label: "Photo", icon: "sparkles" },
  { id: "video", label: "Video", icon: "zap" },
];

const NEXT_FLASH: Record<"off" | "on" | "auto", "off" | "on" | "auto"> = { off: "on", on: "auto", auto: "off" };

export const CameraCaptureSheet: React.FC<CameraCaptureSheetProps> = ({
  open = true,
  title = "Scan document",
  modes = DEFAULT_MODES,
  mode = "scan",
  flash = "off",
  autoDetect = true,
  hint = "Align the document inside the frame",
  galleryImage,
  className = "",
  children,
  onClose,
  onFlashToggle,
  onFilter,
  onAutoToggle,
  onModeChange,
  onCapture,
  onGallery,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose?.();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const flashTone =
    flash === "off"
      ? "text-zinc-300 hover:text-white"
      : "bg-white/15 text-amber-300 hover:text-amber-200";

  return (
    <div
      data-camera-sheet
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 z-50 flex flex-col bg-zinc-950 text-white ${className}`}
    >
      <div data-camera-topbar className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          data-camera-close
          aria-label="Close camera"
          onClick={() => onClose?.()}
          className="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <UiIcon name="x" size={20} />
        </button>
        <p data-camera-title className="text-sm font-semibold tracking-wide">
          {title}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-camera-flash
            data-camera-flash-state={flash}
            aria-label={`Flash ${flash}`}
            aria-pressed={flash !== "off"}
            onClick={() => onFlashToggle?.(NEXT_FLASH[flash])}
            className={`rounded-full p-2 transition-colors ${flashTone}`}
          >
            <UiIcon name="zap" size={18} />
          </button>
          <button
            type="button"
            data-camera-filter
            aria-label="Filters"
            onClick={() => onFilter?.()}
            className="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <UiIcon name="sparkles" size={18} />
          </button>
          <button
            type="button"
            data-camera-auto
            aria-label="Auto capture"
            aria-pressed={autoDetect}
            onClick={() => onAutoToggle?.(!autoDetect)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              autoDetect ? "bg-emerald-500/20 text-emerald-300" : "text-zinc-400 hover:text-white"
            }`}
          >
            Auto
          </button>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center px-5">
        <div
          data-camera-viewfinder
          className="relative aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-b from-zinc-800 via-zinc-900 to-black"
        >
          {children ?? (
            <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.10),transparent_60%)]" />
          )}
          {/* Document edge frame: four corner brackets in the scanner accent. */}
          <div
            data-camera-frame
            data-camera-frame-active={autoDetect ? "true" : "false"}
            aria-hidden="true"
            className={`absolute inset-6 transition-opacity ${autoDetect ? "opacity-100" : "opacity-0"}`}
          >
            <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-2 border-t-2 border-blue-400" />
            <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-2 border-t-2 border-blue-400" />
            <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-2 border-l-2 border-blue-400" />
            <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-2 border-r-2 border-blue-400" />
          </div>
          <p
            data-camera-hint
            className="absolute inset-x-6 bottom-4 text-center text-[11px] leading-4 text-white/70"
          >
            {hint}
          </p>
        </div>
      </div>

      <div data-camera-modes className="flex justify-center gap-1 px-4 pt-3">
        {modes.map((entry) => {
          const active = entry.id === mode;
          return (
            <button
              key={entry.id}
              type="button"
              data-camera-mode={entry.id}
              data-camera-mode-active={active ? "true" : "false"}
              aria-pressed={active}
              onClick={() => onModeChange?.(entry.id)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
                active ? "bg-white text-zinc-900" : "text-zinc-400 hover:text-white"
              }`}
            >
              {entry.icon && <UiIcon name={entry.icon} size={14} />}
              {entry.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between px-8 pb-8 pt-4">
        <button
          type="button"
          data-camera-gallery
          aria-label="Open gallery"
          onClick={() => onGallery?.()}
          className="h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-white/5"
        >
          {galleryImage ? (
            <img src={galleryImage} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-zinc-500">
              <UiIcon name="image" size={18} />
            </span>
          )}
        </button>

        <button
          type="button"
          data-camera-shutter
          aria-label="Take picture"
          onClick={() => onCapture?.()}
          className="group relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-white/85 transition-transform active:scale-95"
        >
          <span className="h-[58px] w-[58px] rounded-full bg-white transition-colors group-active:bg-zinc-200" />
        </button>

        <span aria-hidden="true" className="h-11 w-11" />
      </div>
    </div>
  );
};

export default CameraCaptureSheet;
