import React from "react";
import { UiIcon } from "./UiIcon";

export interface StoryItem {
  id: string;
  name: string;
  avatar?: string;
  seen?: boolean;
  live?: boolean;
}

export interface StoriesRailProps {
  items: StoryItem[];
  heading?: string;
  addLabel?: string;
  showAdd?: boolean;
  className?: string;
  onSelect?: (item: StoryItem) => void;
  onAdd?: () => void;
}

const initialsOf = (name: string): string =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase() || "?";

/**
 * StoriesRail - horizontally scrolling story avatars with unseen gradient
 * rings, seen muted rings, live badges and a leading "your story" add tile.
 */
export const StoriesRail: React.FC<StoriesRailProps> = ({
  items,
  heading = "Stories",
  addLabel = "Your story",
  showAdd = true,
  className = "",
  onSelect,
  onAdd,
}) => {
  if (!items.length && !showAdd) return null;

  return (
    <section data-stories-rail className={`min-w-0 ${className}`}>
      {heading ? (
        <h3 data-stories-heading className="px-0.5 text-[12px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {heading}
        </h3>
      ) : null}

      <div className="mt-2 flex gap-3 overflow-x-auto pb-1">
        {showAdd ? (
          <button
            type="button"
            data-story-add
            onClick={onAdd}
            className="group flex w-16 shrink-0 flex-col items-center gap-1.5"
          >
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-zinc-300 text-zinc-400 transition-colors group-hover:border-zinc-400 group-hover:text-zinc-600 dark:border-zinc-700 dark:text-zinc-500">
              <UiIcon name="plus" size={18} />
            </span>
            <span className="w-16 truncate text-center text-[10px] text-zinc-500 dark:text-zinc-400">{addLabel}</span>
          </button>
        ) : null}

        {items.map((item) => {
          const unseen = !item.seen;
          return (
            <button
              key={item.id}
              type="button"
              data-story-item={item.id}
              data-story-seen={item.seen ? "true" : "false"}
              onClick={() => onSelect?.(item)}
              className="group flex w-16 shrink-0 flex-col items-center gap-1.5"
            >
              <span
                data-story-ring
                className={`relative flex h-14 w-14 items-center justify-center rounded-full p-[2.5px] ${
                  unseen
                    ? "bg-gradient-to-tr from-fuchsia-500 via-rose-500 to-amber-400"
                    : "bg-zinc-200 dark:bg-zinc-700"
                }`}
              >
                <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white p-[2px] dark:bg-zinc-950">
                  {item.avatar ? (
                    <img src={item.avatar} alt="" className="h-full w-full rounded-full object-cover" loading="lazy" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className={`flex h-full w-full items-center justify-center rounded-full text-[12px] font-semibold ${
                        unseen
                          ? "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                          : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
                      }`}
                    >
                      {initialsOf(item.name)}
                    </span>
                  )}
                </span>
                {item.live ? (
                  <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wide text-white ring-2 ring-white dark:ring-zinc-950">
                    Live
                  </span>
                ) : null}
              </span>
              <span
                className={`w-16 truncate text-center text-[10px] ${
                  unseen ? "font-medium text-zinc-700 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-500"
                }`}
              >
                {item.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default StoriesRail;
