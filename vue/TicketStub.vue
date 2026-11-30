<template>
  <div data-ticket-stub class="w-full max-w-sm" :class="className">
    <div class="relative overflow-hidden rounded-3xl border border-zinc-200/60 shadow-sm dark:border-zinc-800">
      <div class="relative bg-gradient-to-br px-5 pb-6 pt-5 text-white" :class="palette.top">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-2">
            <span aria-hidden="true" class="h-2 w-2 rounded-full bg-white/80" />
            <span
              v-if="brand"
              class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80"
            >
              {{ brand }}
            </span>
          </span>
          <span
            data-ticket-eyebrow
            class="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80"
          >
            {{ eyebrow }}
          </span>
        </div>

        <p data-ticket-title class="mt-5 text-2xl font-semibold leading-tight tracking-tight">{{ title }}</p>
        <p v-if="subtitle" data-ticket-subtitle class="mt-1 text-[12px] text-white/70">{{ subtitle }}</p>

        <dl
          v-if="meta.length"
          data-ticket-meta
          class="mt-5 grid gap-4 border-t border-white/15 pt-4"
          :style="{ gridTemplateColumns: metaTemplate }"
        >
          <div v-for="field in meta" :key="field.label">
            <dt class="text-[9px] uppercase tracking-[0.14em] text-white/50">{{ field.label }}</dt>
            <dd
              class="mt-1 truncate text-sm font-semibold text-white"
              :class="field.mono ? 'font-mono tracking-tight' : ''"
            >
              {{ field.value }}
            </dd>
          </div>
        </dl>
      </div>

      <div class="relative bg-white px-5 py-5 dark:bg-zinc-900">
        <template v-if="perforated">
          <span aria-hidden="true" class="absolute -top-2.5 left-4 h-5 w-5 rounded-full" :class="surfaceClassName" />
          <span aria-hidden="true" class="absolute -top-2.5 right-4 h-5 w-5 rounded-full" :class="surfaceClassName" />
          <span
            aria-hidden="true"
            class="absolute inset-x-8 top-0 border-t border-dashed border-zinc-200 dark:border-zinc-700"
          />
        </template>

        <div class="flex items-center gap-4 pt-1">
          <svg
            v-if="showCode"
            role="img"
            aria-label="Scannable code placeholder"
            :width="84"
            :height="84"
            viewBox="0 0 84 84"
            class="shrink-0 rounded-lg bg-white p-1 ring-1 ring-zinc-200 dark:ring-zinc-700"
          >
            <rect width="84" height="84" fill="#ffffff" />
            <rect
              v-for="(cell, index) in qrRects"
              :key="index"
              :x="cell.x"
              :y="cell.y"
              :width="cell.w"
              :height="cell.w"
              :rx="cell.r"
              fill="#18181b"
            />
          </svg>
          <div class="min-w-0 flex-1">
            <p
              v-if="codeLabel"
              data-ticket-code-label
              class="break-all font-mono text-[11px] leading-4 text-zinc-500 dark:text-zinc-400"
            >
              {{ codeLabel }}
            </p>
            <div v-if="$slots.default" class="mt-2 text-[12px] text-zinc-600 dark:text-zinc-300">
              <slot />
            </div>
            <p v-if="footnote" class="mt-2 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">{{ footnote }}</p>
          </div>
        </div>

        <div v-if="barcode" aria-hidden="true" class="mt-3 flex h-8 items-end gap-[1px] overflow-hidden">
          <span
            v-for="(bar, index) in bars"
            :key="index"
            class="bg-zinc-900 dark:bg-zinc-200"
            :style="{ width: bar.width + 'px', height: bar.height + '%' }"
          />
        </div>

        <div v-if="actions.length" class="mt-4 flex flex-wrap gap-2">
          <button
            v-for="action in actions"
            :key="action.label"
            type="button"
            :data-ticket-action="action.label"
            class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            :class="
              action.variant === 'ghost'
                ? 'border border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                : `text-white ${palette.accent}`
            "
            @click="emit('action', action.label)"
          >
            {{ action.label }}
            <UiIcon v-if="action.variant === 'ghost'" name="arrow-right" :size="13" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

type Tone = 'indigo' | 'slate' | 'emerald' | 'rose' | 'amber';

interface TicketField {
  label: string;
  value: string;
  mono?: boolean;
}

interface TicketAction {
  label: string;
  variant?: 'primary' | 'ghost';
}

const props = withDefaults(
  defineProps<{
    title: string;
    eyebrow?: string;
    brand?: string;
    subtitle?: string;
    meta?: TicketField[];
    code?: string;
    codeLabel?: string;
    barcode?: boolean;
    footnote?: string;
    tone?: Tone;
    perforated?: boolean;
    actions?: TicketAction[];
    surfaceClassName?: string;
    className?: string;
  }>(),
  {
    eyebrow: 'Boarding pass',
    brand: '',
    subtitle: '',
    meta: () => [],
    code: undefined,
    codeLabel: '',
    barcode: false,
    footnote: '',
    tone: 'indigo',
    perforated: true,
    actions: () => [],
    surfaceClassName: 'bg-zinc-50 dark:bg-zinc-950',
    className: '',
  },
);

const emit = defineEmits<{ (e: 'action', label: string): void }>();

const TONES: Record<Tone, { top: string; accent: string }> = {
  indigo: { top: 'from-indigo-600 via-indigo-700 to-slate-900', accent: 'bg-indigo-600 hover:bg-indigo-500' },
  slate: { top: 'from-slate-700 via-slate-800 to-zinc-900', accent: 'bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900' },
  emerald: { top: 'from-emerald-600 via-emerald-700 to-teal-900', accent: 'bg-emerald-600 hover:bg-emerald-500' },
  rose: { top: 'from-rose-600 via-rose-700 to-pink-900', accent: 'bg-rose-600 hover:bg-rose-500' },
  amber: { top: 'from-amber-500 via-orange-600 to-amber-800', accent: 'bg-amber-600 hover:bg-amber-500' },
};

const palette = computed(() => TONES[props.tone] ?? TONES.indigo);
const metaTemplate = computed(
  () => `repeat(${Math.min(props.meta.length || 1, 4)}, minmax(0, 1fr))`,
);
const showCode = computed(() => props.code !== undefined || Boolean(props.codeLabel));

const hash = (value: string): number => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const seed = computed(() => props.code ?? `${props.brand}${props.title}${props.subtitle}`);

const isFinder = (row: number, col: number, size: number): boolean => {
  const inBox = (r0: number, c0: number) => {
    const r = row - r0;
    const c = col - c0;
    if (r < 0 || c < 0 || r > 6 || c > 6) return false;
    const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
    return ring === 3 || ring <= 1;
  };
  return inBox(0, 0) || inBox(0, size - 7) || inBox(size - 7, 0);
};

const qrRects = computed(() => {
  const dim = 21;
  const step = 84 / dim;
  let state = hash(seed.value) || 0x9e3779b9;
  const rects: { x: number; y: number; w: number; r: number }[] = [];
  for (let row = 0; row < dim; row += 1) {
    for (let col = 0; col < dim; col += 1) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      const on = ((state >>> 0) & 1) === 1 || isFinder(row, col, dim);
      if (on) {
        rects.push({ x: col * step, y: row * step, w: step * 0.92, r: step * 0.18 });
      }
    }
  }
  return rects;
});

const bars = computed(() => {
  let state = hash(seed.value) || 7;
  return Array.from({ length: 44 }, (_, index) => {
    state = (state * 1103515245 + 12345) >>> 0;
    return { width: 1 + (state % 3), height: 60 + ((index * 37) % 40) };
  });
});
</script>
