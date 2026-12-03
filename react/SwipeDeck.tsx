import React, { useEffect, useState } from "react";
import { UiIcon } from "./UiIcon";

export interface SwipeCard {
  id: string;
  name: string;
  age?: number;
  subtitle?: string;
  image?: string;
  bio?: string;
  meta?: string[];
  verified?: boolean;
}

export type SwipeDirection = "left" | "right" | "up";

export interface SwipeDeckProps {
  cards: SwipeCard[];
  /** Controlled index of the top card. */
  index?: number;
  emptyText?: string;
  passLabel?: string;
  superLabel?: string;
  likeLabel?: string;
  className?: string;
  onSwipe?: (card: SwipeCard, direction: SwipeDirection) => void;
  onAction?: (action: "pass" | "like" | "superlike", card: SwipeCard) => void;
  onIndexChange?: (index: number) => void;
}

const ACTION_DIRECTION: Record<"pass" | "like" | "superlike", SwipeDirection> = {
  pass: "left",
  like: "right",
  superlike: "up",
};

const initialOf = (name: string): string => (name.trim().charAt(0) || "?").toUpperCase();

/**
 * SwipeDeck - stacked profile cards with pass / super-like / like controls,
 * keyboard shortcuts and an exhausted empty state.
 */
export const SwipeDeck: React.FC<SwipeDeckProps> = ({
  cards,
  index,
  emptyText = "You're all caught up. Check back later for new profiles.",
  passLabel = "Pass",
  superLabel = "Super like",
  likeLabel = "Like",
  className = "",
  onSwipe,
  onAction,
  onIndexChange,
}) => {
  const [internal, setInternal] = useState(0);
  const current = Math.max(0, Math.min(index ?? internal, cards.length));
  const card = cards[current];
  const behind = cards[current + 1];

  useEffect(() => {
    if (index === undefined) setInternal(0);
  }, [index]);

  const act = (action: "pass" | "like" | "superlike") => {
    if (!card) return;
    onAction?.(action, card);
    onSwipe?.(card, ACTION_DIRECTION[action]);
    const next = current + 1;
    if (index === undefined) setInternal(next);
    onIndexChange?.(next);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!card) return;
      if (event.key === "ArrowLeft") act("pass");
      else if (event.key === "ArrowRight") act("like");
      else if (event.key === "ArrowUp") act("superlike");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!card) {
    return (
      <section
        data-swipe-deck
        data-swipe-empty
        className={`rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-950 ${className}`}
      >
        <span
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
        >
          <UiIcon name="users" size={22} />
        </span>
        <p className="mt-3 text-[13px] font-medium text-zinc-600 dark:text-zinc-300">{emptyText}</p>
      </section>
    );
  }

  return (
    <section data-swipe-deck className={`select-none ${className}`}>
      <div className="relative h-[380px]">
        {behind ? (
          <article
            aria-hidden="true"
            data-swipe-card-behind
            className="absolute inset-x-4 top-2 h-full origin-bottom scale-[0.96] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 opacity-70 dark:border-zinc-800 dark:bg-zinc-900"
          >
            {behind.image ? (
              <img src={behind.image} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-500 to-violet-600 text-5xl font-bold text-white/80">
                {initialOf(behind.name)}
              </div>
            )}
          </article>
        ) : null}

        <article
          data-swipe-card={card.id}
          className="absolute inset-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
        >
          {card.image ? (
            <img
              src={card.image}
              alt={card.name}
              className="h-full w-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-blue-500 to-violet-600 text-6xl font-bold text-white/80">
              {initialOf(card.name)}
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-16 text-white">
            <p data-swipe-name className="flex items-center gap-1.5 text-xl font-bold tracking-tight">
              {card.name}
              {typeof card.age === "number" ? <span className="font-normal text-white/80">{card.age}</span> : null}
              {card.verified ? (
                <span
                  data-swipe-verified
                  className="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-medium backdrop-blur"
                >
                  <UiIcon name="check" size={9} />
                  Verified
                </span>
              ) : null}
            </p>
            {card.subtitle ? <p className="mt-0.5 text-[12px] text-white/80">{card.subtitle}</p> : null}
            {card.bio ? <p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-white/75">{card.bio}</p> : null}
            {card.meta?.length ? (
              <div data-swipe-meta className="mt-2 flex flex-wrap gap-1">
                {card.meta.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-medium backdrop-blur"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </article>
      </div>

      <div data-swipe-actions className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          data-swipe-action="pass"
          onClick={() => act("pass")}
          aria-label={passLabel}
          title={passLabel}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm transition-transform hover:scale-105 hover:text-rose-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
        >
          <UiIcon name="x" size={20} />
        </button>
        <button
          type="button"
          data-swipe-action="superlike"
          onClick={() => act("superlike")}
          aria-label={superLabel}
          title={superLabel}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-amber-500 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900"
        >
          <UiIcon name="star" size={18} />
        </button>
        <button
          type="button"
          data-swipe-action="like"
          onClick={() => act("like")}
          aria-label={likeLabel}
          title={likeLabel}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition-transform hover:scale-105 hover:bg-blue-700"
        >
          <UiIcon name="check" size={22} />
        </button>
      </div>

      <p data-swipe-counter className="mt-2 text-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">
        {current + 1} / {cards.length}
      </p>
    </section>
  );
};

export default SwipeDeck;