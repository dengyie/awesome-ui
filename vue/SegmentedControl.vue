<template>
  <div
    v-if="variant === 'underline'"
    :data-segmented-control="variant"
    role="radiogroup"
    :aria-label="ariaLabel"
    class="inline-flex items-stretch border-b border-zinc-200 dark:border-zinc-700"
    :class="className"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="option.value === current ? 'true' : 'false'"
      :data-segment="option.value"
      :data-segment-active="option.value === current ? 'true' : 'false'"
      :disabled="disabled"
      class="inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
      :class="[
        option.value === current
          ? 'border-indigo-600 text-zinc-900 dark:border-indigo-400 dark:text-zinc-100'
          : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
        disabled ? 'cursor-not-allowed opacity-50' : '',
      ]"
      @click="!disabled && handleChange(option.value)"
    >
      <UiIcon v-if="option.icon" :name="option.icon" :size="14" />
      {{ option.label }}
      <span
        v-if="option.badge !== undefined"
        class="rounded-full px-1.5 py-px font-mono text-[10px]"
        :class="
          option.value === current
            ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
        "
      >
        {{ option.badge }}
      </span>
    </button>
  </div>

  <div
    v-else
    :data-segmented-control="variant"
    role="radiogroup"
    :aria-label="ariaLabel"
    class="relative inline-flex rounded-full bg-zinc-100 p-0.5 dark:bg-zinc-800"
    :class="[fullWidth ? 'flex w-full' : '', className]"
  >
    <span
      v-if="options.length"
      data-segment-thumb
      aria-hidden="true"
      class="absolute inset-y-0.5 rounded-full bg-white shadow-sm transition-[left,width] duration-200 dark:bg-zinc-950"
      :style="{
        left: `calc(${(activeIndex / options.length) * 100}% + 2px)`,
        width: `calc(${100 / options.length}% - 4px)`,
      }"
    />
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      role="radio"
      :aria-checked="option.value === current ? 'true' : 'false'"
      :data-segment="option.value"
      :data-segment-active="option.value === current ? 'true' : 'false'"
      :disabled="disabled"
      class="relative z-[1] flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
      :class="[
        option.value === current
          ? 'text-zinc-900 dark:text-zinc-100'
          : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200',
        size === 'sm' ? 'h-7 px-2.5' : 'h-8 px-3.5',
        disabled ? 'cursor-not-allowed opacity-50' : '',
      ]"
      @click="!disabled && handleChange(option.value)"
    >
      <UiIcon v-if="option.icon" :name="option.icon" :size="14" />
      {{ option.label }}
      <span
        v-if="option.badge !== undefined"
        class="rounded-full px-1.5 py-px font-mono text-[10px]"
        :class="
          option.value === current ? 'bg-zinc-100 dark:bg-zinc-800' : 'bg-white/70 dark:bg-zinc-700/50 text-zinc-500'
        "
      >
        {{ option.badge }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

interface SegmentOption {
  value: string;
  label: string;
  icon?: string;
  badge?: string | number;
}

const props = withDefaults(
  defineProps<{
    options?: SegmentOption[];
    value?: string;
    variant?: 'pill' | 'underline';
    size?: 'sm' | 'md';
    disabled?: boolean;
    fullWidth?: boolean;
    ariaLabel?: string;
    className?: string;
  }>(),
  {
    options: () => [],
    value: '',
    variant: 'pill',
    size: 'md',
    disabled: false,
    fullWidth: false,
    ariaLabel: 'Options',
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'change', value: string): void;
}>();

const current = computed(() => props.value || props.options[0]?.value || '');
const activeIndex = computed(() =>
  Math.max(0, props.options.findIndex((option) => option.value === current.value))
);

const handleChange = (value: string) => emit('change', value);
</script>
