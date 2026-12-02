import React from "react";
import { UiIcon } from "./UiIcon";

export interface ReviewPhoto {
  id?: string;
  url: string;
  alt?: string;
}

export interface ReviewPhotoItem {
  id: string;
  author: string;
  date: string;
  rating: number;
  body: string;
  photos?: ReviewPhoto[];
  helpful?: number;
  verified?: boolean;
}

export interface ReviewPhotoGalleryProps {
  reviews: ReviewPhotoItem[];
  /** Average rating; derived from `reviews` when omitted. */
  rating?: number;
  /** Total review count; defaults to `reviews.length`. */
  count?: number;
  /** 5→1 star buckets; derived from `reviews` when omitted. */
  distribution?: { stars: number; count: number }[];
  heading?: string;
  /** Controlled star filter (1–5), `null` for all. */
  filter?: number | null;
  className?: string;
  onFilterChange?: (stars: number | null) => void;
  onPhotoClick?: (review: ReviewPhotoItem, index: number) => void;
  onHelpful?: (review: ReviewPhotoItem) => void;
}

const STAR_TIERS = [5, 4, 3, 2, 1];

const initialOf = (name: string): string => (name.trim().charAt(0) || "?").toUpperCase();

const Stars = ({ value, size = 13 }: { value: number; size?: number }) => {
  const filled = Math.round(value);
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" aria-hidden="true">
      {STAR_TIERS.slice().reverse().map((star) => (
        <UiIcon
          key={star}
          name="star"
          size={size}
          fill={star <= filled ? "currentColor" : "none"}
          className={star <= filled ? "text-amber-500" : "text-zinc-300 dark:text-zinc-600"}
        />
      ))}
    </span>
  );
};

/**
 * ReviewPhotoGallery - rating summary with a 5→1 star histogram and review
 * cards carrying user photos, verified badges and helpful votes.
 */
export const ReviewPhotoGallery: React.FC<ReviewPhotoGalleryProps> = ({
  reviews,
  rating,
  count,
  distribution,
  heading = "Customer reviews",
  filter = null,
  className = "",
  onFilterChange,
  onPhotoClick,
  onHelpful,
}) => {
  const buckets =
    distribution ??
    STAR_TIERS.map((stars) => ({
      stars,
      count: reviews.filter((review) => Math.round(review.rating) === stars).length,
    }));
  const total = count ?? reviews.length;
  const average = typeof rating === "number"
    ? rating
    : reviews.length
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
      : 0;
  const maxBucket = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const visible = reviews.filter((review) => filter === null || Math.round(review.rating) === filter);

  return (
    <section
      data-review-gallery
      className={`rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 ${className}`}
    >
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 data-review-heading className="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            {heading}
          </h3>
          <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            {total} review{total === 1 ? "" : "s"} · {visible.length} shown
          </p>
        </div>
        {filter !== null ? (
          <button
            type="button"
            data-review-clear
            onClick={() => onFilterChange?.(null)}
            className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <UiIcon name="x" size={12} />
            Clear {filter}★
          </button>
        ) : null}
      </header>

      <div data-review-summary className="mt-4 grid gap-5 sm:grid-cols-[130px_minmax(0,1fr)] sm:items-center">
        <div className="flex items-baseline gap-2 sm:block sm:text-center">
          <p data-review-average className="text-4xl font-bold leading-none tracking-tight text-zinc-900 dark:text-zinc-50">
            {average.toFixed(1)}
          </p>
          <div className="mt-1 flex items-center gap-1.5 sm:justify-center">
            <Stars value={average} size={14} />
            <span className="text-[11px] text-zinc-400 dark:text-zinc-500">out of 5</span>
          </div>
        </div>

        <div className="space-y-1.5">
          {buckets.map((bucket) => {
            const active = filter === bucket.stars;
            const pct = Math.round((bucket.count / Math.max(1, total)) * 100);
            return (
              <button
                key={bucket.stars}
                type="button"
                data-review-dist-row={bucket.stars}
                aria-pressed={active}
                onClick={() => onFilterChange?.(active ? null : bucket.stars)}
                className={`flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors ${
                  active ? "bg-amber-50 dark:bg-amber-950/30" : "hover:bg-zinc-50 dark:hover:bg-zinc-900"
                }`}
              >
                <span className="w-8 shrink-0 text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-300">
                  {bucket.stars}★
                </span>
                <span aria-hidden="true" className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                  <span
                    data-review-bar={bucket.stars}
                    className="block h-full rounded-full bg-amber-400"
                    style={{ width: `${Math.max(bucket.count ? 4 : 0, Math.round((bucket.count / maxBucket) * 100))}%` }}
                  />
                </span>
                <span className="w-9 shrink-0 text-right text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div data-review-list className="mt-5 space-y-3">
        {visible.length === 0 ? (
          <p data-review-empty className="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[12px] text-zinc-400 dark:border-zinc-700 dark:text-zinc-500">
            No reviews match this rating yet.
          </p>
        ) : (
          visible.map((review) => (
            <article
              key={review.id}
              data-review-card={review.id}
              className="rounded-xl border border-zinc-100 p-3.5 dark:border-zinc-800"
            >
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[12px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                >
                  {initialOf(review.author)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">
                    {review.author}
                    {review.verified ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                        <UiIcon name="check" size={9} />
                        Verified
                      </span>
                    ) : null}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <Stars value={review.rating} size={11} />
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500">{review.date}</span>
                  </div>
                </div>
              </div>

              <p data-review-body className="mt-2 text-[12px] leading-5 text-zinc-600 dark:text-zinc-300">
                {review.body}
              </p>

              {review.photos?.length ? (
                <div data-review-photos className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {review.photos.map((photo, index) => (
                    <button
                      key={photo.id ?? `${review.id}-${index}`}
                      type="button"
                      data-review-photo={index}
                      onClick={() => onPhotoClick?.(review, index)}
                      className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200 transition-transform hover:-translate-y-0.5 dark:bg-zinc-800 dark:ring-zinc-700"
                    >
                      <img src={photo.url} alt={photo.alt ?? `${review.author} photo ${index + 1}`} className="h-full w-full object-cover" loading="lazy" />
                    </button>
                  ))}
                </div>
              ) : null}

              <div className="mt-2.5 flex items-center justify-end">
                <button
                  type="button"
                  data-review-helpful={review.id}
                  onClick={() => onHelpful?.(review)}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <UiIcon name="thumbs-up" size={12} />
                  Helpful{typeof review.helpful === "number" ? ` · ${review.helpful}` : ""}
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
};

export default ReviewPhotoGallery;
