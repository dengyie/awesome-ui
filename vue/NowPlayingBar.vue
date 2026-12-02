<template>
  <div
    data-now-playing
    class="flex items-center gap-3 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-sm dark:border-zinc-800 dark:bg-zinc-950"
    :class="className"
  >
    <div
      data-now-playing-artwork
      class="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400"
    >
      <img v-if="artwork" :src="artwork" alt="" class="h-full w-full object-cover" loading="lazy" />
      <svg
        v-else
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        :stroke-width="1.6"
        aria-hidden="true"
        class="h-6 w-6 text-white/80"
      >
        <path d="M9 18V6l10-2v12" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
      </svg>
      <span v-if="playing" aria-hidden="true" class="absolute bottom-1 right-1 flex gap-[2px]">
        <span class="h-2 w-[2px] animate-pulse rounded-full bg-white/90" />
        <span class="h-3 w-[2px] animate-pulse rounded-full bg-white/70" />
        <span class="h-1.5 w-[2px] animate-pulse rounded-full bg-white/50" />
      </span>
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-2">
        <p data-now-playing-title class="truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">{{ title }}</p>
        <button
          type="button"
          data-now-playing-like
          :aria-label="liked ? 'Remove from favourites' : 'Add to favourites'"
          :aria-pressed="liked"
          class="shrink-0 rounded-full p-1 transition-colors"
          :class="liked ? 'text-rose-500' : 'text-zinc-300 hover:text-zinc-500 dark:text-zinc-600 dark:hover:text-zinc-400'"
          @click="emit('like')"
        >
          <svg
            viewBox="0 0 24 24"
            :fill="liked ? 'currentColor' : 'none'"
            stroke="currentColor"
            :stroke-width="1.8"
            aria-hidden="true"
            class="h-3.5 w-3.5"
          >
            <path
              d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
      <p data-now-playing-artist class="truncate text-[10px] text-zinc-500 dark:text-zinc-400">{{ artist }}</p>

      <div class="mt-1 flex items-center gap-2">
        <span data-now-playing-elapsed class="w-7 shrink-0 text-right text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
          {{ mmss(current) }}
        </span>
        <div
          data-now-playing-track
          role="slider"
          aria-label="Seek"
          :aria-valuemin="0"
          :aria-valuemax="Math.round(safeDuration)"
          :aria-valuenow="Math.round(current)"
          tabindex="0"
          class="group relative flex-1 cursor-pointer py-1.5"
          @click="seekFromEvent"
          @keydown="seekFromKey"
        >
          <span aria-hidden="true" class="block h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <span
              data-now-playing-progress
              class="block h-full rounded-full bg-zinc-900 dark:bg-zinc-100"
              :style="{ width: ratio * 100 + '%' }"
            />
          </span>
          <span
            aria-hidden="true"
            class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-900 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-zinc-100"
            :style="{ left: ratio * 100 + '%' }"
          />
        </div>
        <span data-now-playing-duration class="w-7 shrink-0 text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
          {{ mmss(safeDuration) }}
        </span>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        data-now-playing-action="previous"
        aria-label="Previous"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click="emit('prev')"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-4 w-4">
          <path d="M19 20 9 12l10-8v16ZM5 4v16" />
        </svg>
      </button>
      <button
        type="button"
        :data-now-playing-action="playing ? 'pause' : 'play'"
        :aria-label="playing ? 'Pause' : 'Play'"
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-transform hover:scale-105 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900"
        @click="emit('toggle-play')"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-5 w-5">
          <path :d="playing ? 'M8 5h3v14H8zM13 5h3v14h-3z' : 'M8 5v14l11-7z'" />
        </svg>
      </button>
      <button
        type="button"
        data-now-playing-action="next"
        aria-label="Next"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click="emit('next')"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-4 w-4">
          <path d="M5 4l10 8-10 8V4Zm14 0v16" />
        </svg>
      </button>
      <button
        type="button"
        data-now-playing-queue
        aria-label="Open play queue"
        class="relative ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click="emit('queue')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" :stroke-width="1.8" aria-hidden="true" class="h-4 w-4">
          <path d="M4 6h16M4 12h16M4 18h10" stroke-linecap="round" />
        </svg>
        <span
          v-if="queueCount && queueCount > 0"
          class="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[8px] font-semibold text-white"
        >
          {{ queueCount > 99 ? '99+' : queueCount }}
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    title: string;
    artist: string;
    artwork?: string;
    playing?: boolean;
    position?: number;
    duration?: number;
    liked?: boolean;
    queueCount?: number;
    className?: string;
  }>(),
  {
    artwork: '',
    playing: false,
    position: 0,
    duration: 0,
    liked: false,
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'toggle-play'): void;
  (e: 'prev'): void;
  (e: 'next'): void;
  (e: 'seek', ratio: number): void;
  (e: 'like'): void;
  (e: 'queue'): void;
}>();

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const mmss = (seconds: number) => {
  const totalSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return Math.floor(totalSeconds / 60) + ':' + String(totalSeconds % 60).padStart(2, '0');
};

const safeDuration = computed(() => (props.duration > 0 ? props.duration : 0));
const current = computed(() => clamp(props.position, 0, safeDuration.value || props.position));
const ratio = computed(() => (safeDuration.value > 0 ? clamp(current.value / safeDuration.value, 0, 1) : 0));

const seekFromEvent = (event: MouseEvent) => {
  if (safeDuration.value <= 0) return;
  const target = event.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  emit('seek', clamp((event.clientX - rect.left) / width, 0, 1));
};

const seekFromKey = (event: KeyboardEvent) => {
  if (safeDuration.value <= 0) return;
  if (event.key === 'ArrowRight') emit('seek', clamp(ratio.value + 0.05, 0, 1));
  if (event.key === 'ArrowLeft') emit('seek', clamp(ratio.value - 0.05, 0, 1));
};
</script>
