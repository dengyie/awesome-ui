<template>
  <section
    data-review-gallery
    class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
    :class="className"
  >
    <header class="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h3 data-review-heading class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {{ heading }}
        </h3>
        <p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          {{ total }} review{{ total === 1 ? '' : 's' }} · {{ visible.length }} shown
        </p>
      </div>
      <button
        v-if="filter !== null"
        type="button"
        data-review-clear
        class="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click="emit('filter-change', null)"
      >
        <UiIcon name="x" :size="12" />
        Clear {{ filter }}★
      </button>
    </header>

    <div data-review-summary class="mt-4 grid gap-5 sm:grid-cols-[130px_minmax(0,1fr)] sm:items-center">
      <div class="flex items-baseline gap-2 sm:block sm:text-center">
        <p data-review-average class="text-4xl font-bold leading-none tracking-tight text-zinc-900 dark:text-zinc-50">
          {{ average.toFixed(1) }}
        </p>
        <div class="mt-1 flex items-center gap-1.5 sm:justify-center">
          <Stars :value="average" :size="14" />
          <span class="text-[11px] text-zinc-400 dark:text-zinc-500">out of 5</span>
        </div>
      </div>

      <div class="space-y-1.5">
        <button
          v-for="bucket in buckets"
          :key="bucket.stars"
          type="button"
          :data-review-dist-row="bucket.stars"
          :aria-pressed="filter === bucket.stars"
          class="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors"
          :class="filter === bucket.stars ? 'bg-amber-50 dark:bg-amber-950/30' : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'"
          @click="emit('filter-change', filter === bucket.stars ? null : bucket.stars)"
        >
          <span class="w-8 shrink-0 text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-300">{{ bucket.stars }}★</span>
          <span aria-hidden="true" class="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <span
              :data-review-bar="bucket.stars"
              class="block h-full rounded-full bg-amber-400"
              :style="{ width: barWidth(bucket) + '%' }"
            />
          </span>
          <span class="w-9 shrink-0 text-right text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">{{ bucketPct(bucket) }}%</span>
        </button>
      </div>
    </div>

    <div data-review-list class="mt-5 space-y-3">
      <p
        v-if="visible.length === 0"
        data-review-empty
        class="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[12px] text-zinc-400 dark:border-zinc-700 dark:text-zinc-500"
      >
        No reviews match this rating yet.
      </p>
      <article
        v-for="review in visible"
        :key="review.id"
        :data-review-card="review.id"
        class="rounded-xl border border-zinc-100 p-3.5 dark:border-zinc-800"
      >
        <div class="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[12px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {{ initialOf(review.author) }}
          </span>
          <div class="min-w-0 flex-1">
            <p class="flex items-center gap-1.5 truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">
              {{ review.author }}
              <span
                v-if="review.verified"
                class="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
              >
                <UiIcon name="check" :size="9" />
                Verified
              </span>
            </p>
            <div class="mt-0.5 flex items-center gap-2">
              <Stars :value="review.rating" :size="11" />
              <span class="text-[10px] text-zinc-400 dark:text-zinc-500">{{ review.date }}</span>
            </div>
          </div>
        </div>

        <p data-review-body class="mt-2 text-[12px] leading-5 text-zinc-600 dark:text-zinc-300">{{ review.body }}</p>

        <div v-if="review.photos && review.photos.length" data-review-photos class="mt-2.5 flex gap-2 overflow-x-auto pb-1">
          <button
            v-for="(photo, index) in review.photos"
            :key="photo.id ?? review.id + '-' + index"
            type="button"
            :data-review-photo="index"
            class="group relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200 transition-transform hover:-translate-y-0.5 dark:bg-zinc-800 dark:ring-zinc-700"
            @click="emit('photo-click', review, index)"
          >
            <img
              :src="photo.url"
              :alt="photo.alt ?? review.author + ' photo ' + (index + 1)"
              class="h-full w-full object-cover"
              loading="lazy"
            />
          </button>
        </div>

        <div class="mt-2.5 flex items-center justify-end">
          <button
            type="button"
            :data-review-helpful="review.id"
            class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
            @click="emit('helpful', review)"
          >
            <UiIcon name="thumbs-up" :size="12" />
            Helpful{{ typeof review.helpful === 'number' ? ' · ' + review.helpful : '' }}
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, h } from 'vue';
import UiIcon from './UiIcon.vue';

interface ReviewPhoto {
  id?: string;
  url: string;
  alt?: string;
}

interface ReviewPhotoItem {
  id: string;
  author: string;
  date: string;
  rating: number;
  body: string;
  photos?: ReviewPhoto[];
  helpful?: number;
  verified?: boolean;
}

const props = withDefaults(
  defineProps<{
    reviews: ReviewPhotoItem[];
    rating?: number;
    count?: number;
    distribution?: { stars: number; count: number }[];
    heading?: string;
    filter?: number | null;
    className?: string;
  }>(),
  {
    heading: 'Customer reviews',
    filter: null,
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'filter-change', stars: number | null): void;
  (e: 'photo-click', review: ReviewPhotoItem, index: number): void;
  (e: 'helpful', review: ReviewPhotoItem): void;
}>();

const STAR_TIERS = [5, 4, 3, 2, 1];

const buckets = computed(
  () =>
    props.distribution ??
    STAR_TIERS.map((stars) => ({
      stars,
      count: props.reviews.filter((review) => Math.round(review.rating) === stars).length,
    })),
);
const total = computed(() => props.count ?? props.reviews.length);
const average = computed(() =>
  typeof props.rating === 'number'
    ? props.rating
    : props.reviews.length
      ? props.reviews.reduce((sum, review) => sum + review.rating, 0) / props.reviews.length
      : 0,
);
const maxBucket = computed(() => Math.max(1, ...buckets.value.map((bucket) => bucket.count)));
const visible = computed(() =>
  props.reviews.filter((review) => props.filter === null || Math.round(review.rating) === props.filter),
);

const initialOf = (name: string) => (name.trim().charAt(0) || '?').toUpperCase();
const barWidth = (bucket: { count: number }) =>
  Math.max(bucket.count ? 4 : 0, Math.round((bucket.count / maxBucket.value) * 100));
const bucketPct = (bucket: { count: number }) => Math.round((bucket.count / Math.max(1, total.value)) * 100);

const starStates = (value: number) => {
  const filled = Math.round(value);
  return [1, 2, 3, 4, 5].map((star) => star <= filled);
};

// Small star row used by both the summary and each review card.
const Stars = (starProps: { value: number; size?: number }) =>
  h(
    'span',
    { class: 'inline-flex items-center gap-0.5 text-amber-500', 'aria-hidden': 'true' },
    starStates(starProps.value).map((on, index) =>
      h(UiIcon, {
        key: index,
        name: 'star',
        size: starProps.size ?? 13,
        fill: on ? 'currentColor' : 'none',
        class: on ? 'text-amber-500' : 'text-zinc-300 dark:text-zinc-600',
      }),
    ),
  );
</script>
