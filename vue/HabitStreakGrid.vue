<template>
  <section
    v-if="cells.length"
    data-habit-grid
    class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
    :class="className"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 data-habit-label class="text-[13px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">{{ label }}</h3>
        <p class="text-[10px] text-zinc-400 dark:text-zinc-500">{{ cells.length }} days tracked</p>
      </div>
      <span
        v-if="typeof streak === 'number' && streak > 0"
        :data-habit-streak="streak"
        class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold tabular-nums text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
      >
        <UiIcon name="zap" :size="11" />
        {{ streak }}-day streak
      </span>
    </header>

    <div class="mt-3 flex gap-1.5">
      <div
        aria-hidden="true"
        class="grid shrink-0 gap-[3px] text-[8px] leading-[12px] text-zinc-400 dark:text-zinc-500"
        :style="{ gridTemplateRows: 'repeat(7, 12px)' }"
      >
        <span v-for="(day, index) in weekdays" :key="day + '-' + index" class="h-3">{{ day }}</span>
      </div>

      <div
        data-habit-cells
        class="grid gap-[3px]"
        :style="{ gridTemplateRows: 'repeat(7, 12px)', gridAutoFlow: 'column' }"
      >
        <button
          v-for="cell in cells"
          :key="cell.date"
          type="button"
          :data-habit-cell="cell.date"
          :data-habit-level="levelOf(cell)"
          :title="cell.date + (cell.note ? ' · ' + cell.note : '')"
          :aria-label="cell.date + ': level ' + levelOf(cell) + ' of 4'"
          class="h-3 w-3 rounded-[3px] transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          :class="LEVEL_CLASS[levelOf(cell)]"
          @click="emit('cell-click', cell)"
        />
      </div>
    </div>

    <footer class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
      <span v-if="legend" data-habit-legend class="inline-flex items-center gap-1 text-[9px] text-zinc-400 dark:text-zinc-500">
        Less
        <span v-for="(tone, index) in LEVEL_CLASS" :key="index" aria-hidden="true" class="h-2.5 w-2.5 rounded-[2px]" :class="tone" />
        More
      </span>
      <span v-else />
      <span v-if="typeof best === 'number'" data-habit-best class="text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">
        Best {{ best }} days
      </span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import UiIcon from './UiIcon.vue';

interface HabitCell {
  date: string;
  level: number;
  note?: string;
}

withDefaults(
  defineProps<{
    cells: HabitCell[];
    label?: string;
    streak?: number;
    best?: number;
    weekdays?: string[];
    legend?: boolean;
    className?: string;
  }>(),
  {
    label: 'Daily habit',
    weekdays: () => ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'],
    legend: true,
    className: '',
  },
);

const emit = defineEmits<{ (e: 'cell-click', cell: HabitCell): void }>();

const LEVEL_CLASS = [
  'bg-zinc-100 dark:bg-zinc-800',
  'bg-emerald-200 dark:bg-emerald-950',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-500 dark:bg-emerald-600',
  'bg-emerald-700 dark:bg-emerald-400',
];

const levelOf = (cell: HabitCell) =>
  Math.max(0, Math.min(4, Math.round(Number.isFinite(cell.level) ? cell.level : 0)));
</script>
