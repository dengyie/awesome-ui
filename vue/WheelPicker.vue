<template>
  <div
    data-wheel-picker
    role="group"
    :aria-label="title || 'Picker'"
    class="w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900"
    :class="className"
  >
    <div class="flex items-center justify-between border-b border-zinc-100 px-3 py-2 dark:border-zinc-800">
      <button
        type="button"
        data-wheel-cancel
        class="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
        @click="emit('cancel')"
      >
        {{ cancelText }}
      </button>
      <span v-if="title" data-wheel-title class="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
        {{ title }}
      </span>
      <button
        type="button"
        data-wheel-done
        class="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
        @click="emit('done', values)"
      >
        {{ doneText }}
      </button>
    </div>

    <div class="relative flex items-start justify-center gap-1 px-3 py-2">
      <span
        data-wheel-band
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-3 top-1/2 h-8 -translate-y-1/2 rounded-md border-y border-zinc-200 bg-zinc-50/80 dark:border-zinc-700 dark:bg-zinc-800/60"
      />
      <div
        v-for="column in columns"
        :key="column.key"
        :data-wheel-column="column.key"
        role="listbox"
        :aria-label="column.label || column.key"
        class="relative z-[1] flex w-20 shrink-0 flex-col justify-center"
        :style="{ height: `${(WINDOW * 2 + 1) * ROW}px` }"
      >
        <button
          v-for="entry in windowOf(column)"
          :key="entry.option.value"
          type="button"
          role="option"
          :aria-selected="entry.active ? 'true' : 'false'"
          :data-wheel-option="entry.option.value"
          :data-wheel-selected="entry.active ? 'true' : 'false'"
          :style="{ height: `${ROW}px`, opacity: entry.active ? 1 : entry.distance === 1 ? 0.55 : 0.3 }"
          class="w-full truncate rounded-md px-1 text-center text-[13px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          :class="
            entry.active
              ? 'font-semibold text-zinc-900 dark:text-zinc-100'
              : 'font-normal text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          "
          @click="!entry.active && selectOption(column.key, entry.option.value)"
        >
          {{ entry.option.label }}
        </button>
      </div>
    </div>

    <div v-if="columns.some((column) => column.label)" class="flex justify-center gap-1 px-3 pb-3">
      <span
        v-for="column in columns"
        :key="column.key"
        :data-wheel-column-label="column.key"
        class="w-20 shrink-0 truncate text-center text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500"
      >
        {{ column.label || '' }}
      </span>
    </div>

    <span data-wheel-value aria-hidden="true" class="sr-only">
      {{ columns.map((column) => `${column.key}:${values[column.key]}`).join(' ') }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';

interface WheelOption {
  value: string;
  label: string;
}

interface WheelColumn {
  key: string;
  label?: string;
  options: WheelOption[];
}

const WINDOW = 2;
const ROW = 32;

const props = withDefaults(
  defineProps<{
    columns?: WheelColumn[];
    value?: Record<string, string>;
    title?: string;
    cancelText?: string;
    doneText?: string;
    className?: string;
  }>(),
  {
    columns: () => [],
    value: () => ({}),
    title: '',
    cancelText: 'Cancel',
    doneText: 'Done',
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'column-change', key: string, value: string, values: Record<string, string>): void;
  (e: 'done', values: Record<string, string>): void;
  (e: 'cancel'): void;
}>();

const values = computed<Record<string, string>>(() => {
  const next: Record<string, string> = {};
  props.columns.forEach((column) => {
    const current = props.value?.[column.key];
    const known = column.options.some((option) => option.value === current);
    next[column.key] = known ? String(current) : (column.options[0]?.value ?? '');
  });
  return next;
});

const windowOf = (column: WheelColumn) => {
  const selected = values.value[column.key];
  const selectedIndex = Math.max(0, column.options.findIndex((option) => option.value === selected));
  const start = Math.max(0, selectedIndex - WINDOW);
  const end = Math.min(column.options.length, selectedIndex + WINDOW + 1);
  return column.options.slice(start, end).map((option, offset) => {
    const distance = Math.abs(start + offset - selectedIndex);
    return { option, distance, active: distance === 0 };
  });
};

const selectOption = (key: string, value: string) => {
  const next = { ...values.value, [key]: value };
  emit('column-change', key, value, next);
};
</script>
