<template>
  <div
    data-activity-rings
    class="flex flex-col items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row sm:items-center sm:gap-6"
    :class="className"
  >
    <svg
      :width="size"
      :height="size"
      :viewBox="`0 0 ${size} ${size}`"
      role="img"
      :aria-label="ariaLabel"
      class="shrink-0"
    >
      <g v-for="(ring, index) in visible" :key="ring.id" :data-ring-id="ring.id" :data-ring-ratio="ratioOf(ring).toFixed(3)">
        <circle
          :cx="size / 2"
          :cy="size / 2"
          :r="radiusOf(index)"
          fill="none"
          :stroke-width="strokeWidth"
          class="stroke-zinc-100 dark:stroke-zinc-800"
        />
        <circle
          :cx="size / 2"
          :cy="size / 2"
          :r="radiusOf(index)"
          fill="none"
          :stroke="colorOf(ring)"
          :stroke-width="strokeWidth"
          stroke-linecap="round"
          :stroke-dasharray="`${circumferenceOf(index)} ${circumferenceOf(index)}`"
          :stroke-dashoffset="circumferenceOf(index) * (1 - ratioOf(ring))"
          :transform="`rotate(-90 ${size / 2} ${size / 2})`"
        />
      </g>
    </svg>

    <div v-if="legend" class="w-full min-w-0 space-y-2.5">
      <div v-for="ring in visible" :key="ring.id" :data-ring-legend="ring.id" class="flex items-center justify-between gap-3">
        <span class="flex min-w-0 items-center gap-2">
          <span aria-hidden="true" class="h-2.5 w-2.5 shrink-0 rounded-full" :style="{ backgroundColor: colorOf(ring) }" />
          <span class="truncate text-[12px] font-medium text-zinc-700 dark:text-zinc-200">{{ ring.label }}</span>
        </span>
        <span class="flex items-baseline gap-1.5">
          <span class="tabular-nums text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">{{ fmt(ring.value) }}</span>
          <span class="text-[11px] text-zinc-400 dark:text-zinc-500">/ {{ fmt(ring.goal) }} {{ ring.unit ?? '' }}</span>
          <span
            class="rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums"
            :class="
              pctOf(ring) >= 100
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
            "
          >
            {{ pctOf(ring) }}%
          </span>
        </span>
      </div>
      <p v-if="caption" class="text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">{{ caption }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

type Tone = 'rose' | 'emerald' | 'sky' | 'amber' | 'indigo' | 'violet';

interface ActivityRing {
  id: string;
  label: string;
  value: number;
  goal: number;
  unit?: string;
  tone?: Tone;
}

const props = withDefaults(
  defineProps<{
    rings: ActivityRing[];
    size?: number;
    strokeWidth?: number;
    gap?: number;
    legend?: boolean;
    caption?: string;
    className?: string;
  }>(),
  {
    size: 176,
    strokeWidth: 14,
    gap: 4,
    legend: true,
    caption: '',
    className: '',
  },
);

const TONES: Record<Tone, string> = {
  rose: '#f43f5e',
  emerald: '#10b981',
  sky: '#0ea5e9',
  amber: '#f59e0b',
  indigo: '#6366f1',
  violet: '#8b5cf6',
};

const visible = computed(() => props.rings.slice(0, 4));
const fmt = (n: number) => (Number.isFinite(n) ? n.toLocaleString('en-US') : '0');
const colorOf = (ring: ActivityRing) => TONES[ring.tone ?? 'rose'] ?? TONES.rose;
const ratioOf = (ring: ActivityRing) => {
  const goal = ring.goal > 0 ? ring.goal : 1;
  return Math.max(0, Math.min(1, ring.value / goal));
};
const pctOf = (ring: ActivityRing) => Math.round((ring.value / (ring.goal > 0 ? ring.goal : 1)) * 100);
const radiusOf = (index: number) => props.size / 2 - props.strokeWidth / 2 - index * (props.strokeWidth + props.gap);
const circumferenceOf = (index: number) => 2 * Math.PI * radiusOf(index);

const ariaLabel = computed(() =>
  visible.value.map((ring) => `${ring.label} ${fmt(ring.value)} of ${fmt(ring.goal)}`).join(', '),
);
</script>
