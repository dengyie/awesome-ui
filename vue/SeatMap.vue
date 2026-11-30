<template>
  <div
    data-seat-map
    class="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
    :class="className"
  >
    <div v-if="title || subtitle" class="mb-3">
      <p v-if="title" class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{{ title }}</p>
      <p v-if="subtitle" class="text-[11px] text-zinc-500 dark:text-zinc-400">{{ subtitle }}</p>
    </div>

    <div class="mb-1.5 grid items-end gap-x-1" :style="{ gridTemplateColumns: template }">
      <template v-for="(cell, index) in headerCells" :key="`h${index}`">
        <span
          v-if="cell.kind === 'letter'"
          class="text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500"
        >
          {{ cell.letter }}
        </span>
        <span v-else aria-hidden="true" />
      </template>
    </div>

    <div class="grid gap-x-1 gap-y-1.5" :style="{ gridTemplateColumns: template }" role="group" aria-label="Cabin seat map">
      <template v-for="(row, rowIndex) in rowCells" :key="`r${rowIndex}`">
        <template v-for="(cell, cellIndex) in row" :key="`r${rowIndex}c${cellIndex}`">
          <span
            v-if="cell.kind === 'row'"
            :data-seat-row="cell.row"
            class="flex h-10 items-center justify-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500"
          >
            {{ cell.row }}
          </span>
          <span v-else-if="cell.kind === 'aisle'" aria-hidden="true" />
          <button
            v-else
            type="button"
            :data-seat-id="cell.id"
            :data-seat-status="statusOf(cell.id ?? '')"
            :data-seat-tier="infoOf(cell.id ?? '').tier ?? ''"
            :aria-pressed="active === cell.id"
            :aria-label="ariaFor(cell.id ?? '')"
            :disabled="disabled || infoOf(cell.id ?? '').status === 'occupied'"
            class="flex h-10 flex-col items-center justify-center gap-0.5 rounded-md border text-[10px] font-medium leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed"
            :class="seatClass(cell.id ?? '')"
            @click="pick(cell.id ?? '')"
          >
            <UiIcon v-if="infoOf(cell.id ?? '').status === 'occupied'" name="x" :size="12" />
            <UiIcon v-else-if="active === cell.id" name="check" :size="13" />
            <span v-else class="text-[9px] uppercase opacity-60">{{ letterOf(cell.id ?? '') }}</span>
            <span
              v-if="priceOf(cell.id ?? '') && infoOf(cell.id ?? '').status !== 'occupied' && active !== cell.id"
              class="text-[9px] opacity-80"
            >
              {{ priceOf(cell.id ?? '') }}
            </span>
          </button>
        </template>
      </template>
    </div>

    <div
      v-if="legend && (tiers.length > 0 || hasOccupied)"
      data-seat-legend
      class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800"
    >
      <span
        v-for="tier in tiers"
        :key="tier.id"
        class="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400"
      >
        <span aria-hidden="true" class="h-2.5 w-2.5 rounded-sm" :class="dotOf(tier.tone ?? 'zinc')" />
        {{ tier.label }}
        <span v-if="tier.price" class="tabular-nums text-zinc-400 dark:text-zinc-500">{{ tier.price }}</span>
      </span>
      <span v-if="hasOccupied" class="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
        <span
          aria-hidden="true"
          class="flex h-2.5 w-2.5 items-center justify-center rounded-sm bg-zinc-200 text-[7px] text-zinc-400 dark:bg-zinc-700"
        >
          ×
        </span>
        Unavailable
      </span>
    </div>

    <div
      v-if="summary"
      data-seat-summary
      class="mt-3 flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-[12px] dark:bg-zinc-900"
    >
      <span v-if="active" class="text-zinc-600 dark:text-zinc-300">
        Seat <span class="font-semibold text-zinc-900 dark:text-zinc-50">{{ active }}</span>
        <template v-if="activeTier"> · {{ activeTier.label }}</template>
      </span>
      <span v-else class="text-zinc-400 dark:text-zinc-500">Tap a seat to select it</span>
      <span v-if="active" class="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
        {{ activePrice ?? 'Included' }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import UiIcon from './UiIcon.vue';

type Tone = 'amber' | 'emerald' | 'indigo' | 'rose' | 'zinc';

interface SeatTier {
  id: string;
  label: string;
  price?: string;
  tone?: Tone;
}

interface SeatInfo {
  id: string;
  status?: 'available' | 'occupied';
  tier?: string;
  price?: string;
  note?: string;
}

type Cell = { kind: 'row' | 'aisle' | 'letter'; id?: string; row?: number; letter?: string };

const props = withDefaults(
  defineProps<{
    layout?: string;
    rows?: number;
    rowStart?: number;
    seats?: SeatInfo[];
    tiers?: SeatTier[];
    selected?: string | null;
    defaultSelected?: string | null;
    rowLabels?: 'left' | 'aisle';
    legend?: boolean;
    summary?: boolean;
    title?: string;
    subtitle?: string;
    disabled?: boolean;
    className?: string;
  }>(),
  {
    layout: 'ABC|DEF',
    rows: 10,
    rowStart: 1,
    seats: () => [],
    tiers: () => [],
    selected: undefined,
    defaultSelected: null,
    rowLabels: 'left',
    legend: true,
    summary: true,
    title: '',
    subtitle: '',
    disabled: false,
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'select', seatId: string | null, seat: SeatInfo | null): void;
}>();

const TONES: Record<Tone, { cell: string; dot: string }> = {
  amber: {
    cell: 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    dot: 'bg-amber-300 dark:bg-amber-700',
  },
  emerald: {
    cell: 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    dot: 'bg-emerald-300 dark:bg-emerald-700',
  },
  indigo: {
    cell: 'border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    dot: 'bg-indigo-300 dark:bg-indigo-700',
  },
  rose: {
    cell: 'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    dot: 'bg-rose-300 dark:bg-rose-700',
  },
  zinc: {
    cell: 'border-zinc-200 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400',
    dot: 'bg-zinc-200 dark:bg-zinc-700',
  },
};

const groups = computed(() =>
  props.layout
    .split('|')
    .map((group) => group.replace(/[^A-Za-z0-9]/g, '').split(''))
    .filter((group) => group.length > 0),
);
const labelInAisle = computed(() => props.rowLabels === 'aisle' && groups.value.length === 2);

const template = computed(() => {
  const columns: string[] = [];
  if (!labelInAisle.value) columns.push('1.5rem');
  groups.value.forEach((group, index) => {
    if (index > 0) columns.push(labelInAisle.value ? '1.9rem' : '1.1rem');
    group.forEach(() => columns.push('minmax(0, 1fr)'));
  });
  return columns.join(' ');
});

const headerCells = computed<Cell[]>(() => {
  const cells: Cell[] = [];
  if (!labelInAisle.value) cells.push({ kind: 'aisle' });
  groups.value.forEach((group, index) => {
    if (index > 0) cells.push({ kind: 'aisle' });
    group.forEach((letter) => cells.push({ kind: 'letter', letter }));
  });
  return cells;
});

const rowNumbers = computed(() =>
  Array.from({ length: Math.max(0, props.rows) }, (_, i) => props.rowStart + i),
);

const rowCells = computed<Cell[][]>(() =>
  rowNumbers.value.map((row) => {
    const cells: Cell[] = [];
    if (!labelInAisle.value) cells.push({ kind: 'row', row });
    groups.value.forEach((group, index) => {
      if (index > 0) cells.push(labelInAisle.value ? { kind: 'row', row } : { kind: 'aisle' });
      group.forEach((letter) => cells.push({ kind: 'letter', id: `${row}${letter}`, letter }));
    });
    return cells;
  }),
);

const lookup = computed(() => new Map(props.seats.map((seat) => [seat.id, seat])));
const tierMap = computed(() => new Map(props.tiers.map((tier) => [tier.id, tier])));
const hasOccupied = computed(() => props.seats.some((seat) => seat.status === 'occupied'));

const internal = ref<string | null>(props.defaultSelected);
const active = computed(() => (props.selected === undefined ? internal.value : props.selected));

const infoOf = (id: string): SeatInfo => lookup.value.get(id) ?? { id };
const tierOf = (id: string) => {
  const tierId = infoOf(id).tier;
  return tierId ? tierMap.value.get(tierId) : undefined;
};
const priceOf = (id: string) => infoOf(id).price ?? tierOf(id)?.price;
const letterOf = (id: string) => id.replace(/^\d+/, '');
const dotOf = (tone: Tone) => TONES[tone].dot;
const statusOf = (id: string) =>
  infoOf(id).status === 'occupied' ? 'occupied' : active.value === id ? 'selected' : 'available';

const activeTier = computed(() => (active.value ? tierOf(active.value) : undefined));
const activePrice = computed(() => (active.value ? priceOf(active.value) : undefined));

const seatClass = (id: string) => {
  const info = infoOf(id);
  if (info.status === 'occupied')
    return 'border-transparent bg-zinc-100 text-zinc-300 dark:bg-zinc-800 dark:text-zinc-600';
  if (active.value === id)
    return 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-500';
  const tone = TONES[tierOf(id)?.tone ?? 'zinc'];
  return `${tone.cell} hover:border-zinc-300 dark:hover:border-zinc-500`;
};

const ariaFor = (id: string) => {
  const info = infoOf(id);
  const price = priceOf(id);
  return `Seat ${id}${price && info.status !== 'occupied' ? `, ${price}` : ''}${
    info.status === 'occupied' ? ', unavailable' : ''
  }${info.note ? `, ${info.note}` : ''}`;
};

const pick = (id: string) => {
  const info = infoOf(id);
  if (props.disabled || info.status === 'occupied') return;
  const next = active.value === id ? null : id;
  if (props.selected === undefined) internal.value = next;
  emit('select', next, next ? info : null);
};
</script>
