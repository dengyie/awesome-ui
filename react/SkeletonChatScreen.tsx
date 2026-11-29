import React from "react";

export interface SkeletonChatScreenProps {
  /** 'two-pane' renders conversation list + thread; 'thread'/'list' render one pane */
  variant?: "two-pane" | "thread" | "list";
  listRows?: number;
  threadRows?: number;
  animated?: boolean;
  className?: string;
}

const BAR_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6"];

const bar = (key: string, width: string, animated: boolean) => (
  <span
    key={key}
    data-skeleton-bar
    className={`h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700 ${width} ${animated ? "animate-pulse" : ""}`}
  />
);

const avatar = (animated: boolean, size = "h-8 w-8") => (
  <span
    data-skeleton-avatar
    className={`${size} shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700 ${animated ? "animate-pulse" : ""}`}
  />
);

const ListRows = ({ rows, animated }: { rows: number; animated: boolean }) => (
  <div data-skeleton-chat-list className="divide-y divide-zinc-100 dark:divide-zinc-800">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} data-skeleton-chat-row={index} className="flex items-center gap-3 px-3 py-3">
        {avatar(animated)}
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          {bar(`l${index}-a`, "w-1/3", animated)}
          {bar(`l${index}-b`, BAR_WIDTHS[index % BAR_WIDTHS.length], animated)}
        </span>
      </div>
    ))}
  </div>
);

const ThreadRows = ({ rows, animated }: { rows: number; animated: boolean }) => (
  <div data-skeleton-chat-thread className="flex flex-col gap-4 px-3 py-4">
    {Array.from({ length: rows }).map((_, index) => (
      <div key={index} data-skeleton-chat-message={index} className={`flex items-start gap-3 ${index % 2 === 1 ? "flex-row-reverse" : ""}`}>
        {avatar(animated)}
        <span className={`flex max-w-[70%] flex-col gap-1.5 rounded-2xl bg-zinc-100 px-3 py-2.5 dark:bg-zinc-800 ${index % 2 === 1 ? "items-end" : "items-stretch"}`}>
          {bar(`t${index}-a`, BAR_WIDTHS[index % BAR_WIDTHS.length], animated)}
          {bar(`t${index}-b`, index % 3 === 0 ? "w-1/2" : "w-2/3", animated)}
        </span>
      </div>
    ))}
  </div>
);

export default function SkeletonChatScreen({
  variant = "two-pane",
  listRows = 8,
  threadRows = 6,
  animated = true,
  className = "",
}: SkeletonChatScreenProps) {
  return (
    <div
      data-skeleton-chat
      data-skeleton-chat-variant={variant}
      aria-hidden="true"
      className={`rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 ${className}`}
    >
      {(variant === "two-pane" || variant === "list") && (
        <div className={`overflow-hidden ${variant === "two-pane" ? "md:w-56 md:border-r md:border-zinc-200 dark:md:border-zinc-800" : ""}`}>
          <ListRows rows={listRows} animated={animated} />
        </div>
      )}
      {(variant === "two-pane" || variant === "thread") && (
        <div className="flex-1">
          <ThreadRows rows={threadRows} animated={animated} />
        </div>
      )}
    </div>
  );
}
