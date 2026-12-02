<template>
  <section
    v-if="frames.length"
    data-radar-timeline
    class="rounded-2xl border border-zinc-700/60 bg-zinc-900/95 p-3.5 text-white shadow-xl backdrop-blur"
    :class="className"
  >
    <div class="flex items-center gap-3">
      <button
        type="button"
        data-radar-play
        :aria-label="playing ? 'Pause radar playback' : 'Play radar playback'"
        :aria-pressed="playing"
        class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-900 transition-transform hover:scale-105 active:scale-95"
        @click="emit('toggle-play')"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-4 w-4">
          <path :d="playing ? 'M8 5h3v14H8zM13 5h3v14h-3z' : 'M8 5v14l11-7z'" />
        </svg>
      </button>

      <div class="min-w-0 flex-1">
        <div class="flex items-baseline justify-between gap-2">
          <p data-radar-frame-label class="text-[12px] font-semibold tabular-nums">{{ frames[active] }}</p>
          <p class="text-[10px] tabular-nums text-white/45">{{ active + 1 }}/{{ frames.length }}</p>
        </div>

        <div
          data-radar-track
          role="slider"
          aria-label="Radar frame"
          :aria-valuemin="0"
          :aria-valuemax="frames.length - 1"
          :aria-valuenow="active"
          tabindex="0"
          class="relative mt-2 cursor-pointer py-1.5"
          @click="frameFromEvent"
          @keydown="frameFromKey"
        >
          <span aria-hidden="true" class="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/20" />
          <span
            aria-hidden="true"
            class="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sky-400"
            :style="{ width: trackPct + '%' }"
          />
          <span aria-hidden="true" class="relative flex items-center justify-between">
            <span
              v-for="(frame, tick) in frames"
              :key="frame + '-' + tick"
              :data-radar-tick="tick"
              class="h-1.5 w-1.5 rounded-full"
              :class="tick <= active ? 'bg-sky-300' : 'bg-white/40'"
            />
          </span>
          <span
            aria-hidden="true"
            class="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-900 bg-white shadow"
            :style="{ left: trackPct + '%' }"
          />
        </div>
      </div>

      <div
        data-radar-ranges
        role="group"
        aria-label="Look-ahead window"
        class="flex shrink-0 rounded-full bg-white/10 p-0.5"
      >
        <button
          v-for="option in ranges"
          :key="option"
          type="button"
          :data-radar-range="option"
          :aria-pressed="option === activeRange"
          class="rounded-full px-2 py-1 text-[10px] font-semibold transition-colors"
          :class="option === activeRange ? 'bg-white text-zinc-900' : 'text-white/60 hover:text-white'"
          @click="emit('range-change', option)"
        >
          {{ option }}
        </button>
      </div>
    </div>

    <div data-radar-legend class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2">
      <span v-for="band in legend" :key="band.label" class="inline-flex items-center gap-1 text-[9px] text-white/60">
        <span aria-hidden="true" class="h-1.5 w-4 rounded-full" :style="{ backgroundColor: band.color }" />
        {{ band.label }}
      </span>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface RadarLegendBand {
  label: string;
  color: string;
}

const props = withDefaults(
  defineProps<{
    frames: string[];
    index?: number;
    playing?: boolean;
    range?: string;
    ranges?: string[];
    legend?: RadarLegendBand[];
    className?: string;
  }>(),
  {
    index: 0,
    playing: false,
    range: '',
    ranges: () => ['1h', '12h'],
    legend: () => [
      { label: 'Extreme', color: '#7c3aed' },
      { label: 'Heavy', color: '#6366f1' },
      { label: 'Moderate', color: '#38bdf8' },
      { label: 'Light', color: '#a7f3d0' },
    ],
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'frame-change', index: number): void;
  (e: 'toggle-play'): void;
  (e: 'range-change', range: string): void;
}>();

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const active = computed(() => clamp(Math.round(props.index), 0, Math.max(0, props.frames.length - 1)));
const activeRange = computed(() => props.range || props.ranges[0] || '');
const trackPct = computed(() => (active.value / Math.max(1, props.frames.length - 1)) * 100);

const frameFromEvent = (event: MouseEvent) => {
  const target = event.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const ratio = clamp((event.clientX - rect.left) / width, 0, 1);
  emit('frame-change', Math.round(ratio * (props.frames.length - 1)));
};

const frameFromKey = (event: KeyboardEvent) => {
  if (event.key === 'ArrowRight') emit('frame-change', clamp(active.value + 1, 0, props.frames.length - 1));
  if (event.key === 'ArrowLeft') emit('frame-change', clamp(active.value - 1, 0, props.frames.length - 1));
};
</script>
