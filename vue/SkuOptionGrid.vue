<template>
  <div
    data-sku-grid
    class="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950"
    :class="className"
  >
    <div v-for="group in groups" :key="group.key" role="group" :aria-label="group.label" :data-sku-group="group.key">
      <div class="mb-2 flex items-baseline gap-1.5">
        <span class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">{{ group.label }}:</span>
        <span v-if="chosen(group)" data-sku-chosen class="text-[13px] text-zinc-600 dark:text-zinc-400">
          {{ chosen(group)?.label }}
        </span>
        <span v-else data-sku-placeholder class="text-[13px] text-zinc-400 dark:text-zinc-500">
          Please select
        </span>
      </div>
      <div :class="(group.layout ?? 'chip') === 'card' ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'">
        <button
          v-for="option in group.options"
          :key="option.value"
          type="button"
          :data-sku-option="option.value"
          :data-sku-selected="isActive(group, option) ? 'true' : 'false'"
          :data-sku-layout="group.layout ?? 'chip'"
          :aria-pressed="isActive(group, option) ? 'true' : 'false'"
          :disabled="disabled || option.disabled"
          class="relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed"
          :class="optionClass(group, option)"
          @click="select(group, option)"
        >
          <span
            v-if="(group.layout ?? 'chip') === 'swatch'"
            aria-hidden="true"
            class="block h-full w-full rounded-full border border-black/10"
            :style="{ backgroundColor: option.color ?? '#d4d4d8' }"
          />
          <template v-if="(group.layout ?? 'chip') === 'card'">
            <img
              v-if="option.image"
              :src="option.image"
              alt=""
              class="h-14 w-full rounded-md object-cover"
              loading="lazy"
            />
            <span
              v-else
              class="flex h-14 w-full items-center justify-center rounded-md bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
            >
              <UiIcon name="image" :size="18" />
            </span>
          </template>
          <span :class="labelClass(group)">
            {{ option.label }}
          </span>
          <span v-if="(group.layout ?? 'chip') === 'card'" class="text-[10px] text-zinc-400">
            {{ option.disabled ? 'Sold out' : option.hint ?? '' }}
          </span>
          <span v-if="(group.layout ?? 'chip') !== 'card' && option.disabled" class="sr-only">Sold out</span>
          <UiIcon
            v-if="isActive(group, option) && (group.layout ?? 'chip') === 'swatch'"
            name="check"
            :size="14"
            class="absolute inset-0 m-auto text-white drop-shadow"
          />
        </button>
      </div>
      <p
        v-if="(group.layout ?? 'chip') !== 'card' && group.options.some((option) => option.disabled)"
        class="mt-1.5 text-[11px] text-zinc-400 dark:text-zinc-500"
      >
        Sold-out options are disabled.
      </p>
    </div>

    <div v-if="showQuantity" class="flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
      <span class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">Quantity</span>
      <div data-sku-quantity class="inline-flex items-center overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
        <button
          type="button"
          data-sku-qty-dec
          aria-label="Decrease quantity"
          :disabled="disabled || qty <= minQuantity"
          class="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900"
          @click="setQty(qty - 1)"
        >
          <UiIcon name="minus" :size="14" />
        </button>
        <span
          data-sku-qty
          role="status"
          class="min-w-9 border-x border-zinc-200 px-2 py-1.5 text-center font-mono text-[13px] text-zinc-900 dark:border-zinc-700 dark:text-zinc-100"
        >
          {{ qty }}
        </span>
        <button
          type="button"
          data-sku-qty-inc
          aria-label="Increase quantity"
          :disabled="disabled || qty >= maxQuantity"
          class="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900"
          @click="setQty(qty + 1)"
        >
          <UiIcon name="plus" :size="14" />
        </button>
      </div>
    </div>

    <button
      type="button"
      data-sku-cta
      :disabled="!ready"
      class="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
      @click="ready && emit('add', { values: value, quantity: qty })"
    >
      {{ ctaLabel }}{{ price ? ` · ${price}` : '' }}
    </button>
    <p v-if="missing.length" data-sku-hint class="text-center text-[11px] text-zinc-400 dark:text-zinc-500">
      Select {{ missing.map((group) => group.label.toLowerCase()).join(' & ') }} to continue
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

interface SkuOption {
  value: string;
  label: string;
  color?: string;
  image?: string;
  hint?: string;
  disabled?: boolean;
}

interface SkuGroup {
  key: string;
  label: string;
  options: SkuOption[];
  layout?: 'swatch' | 'chip' | 'card';
  required?: boolean;
}

const props = withDefaults(
  defineProps<{
    groups?: SkuGroup[];
    value?: Record<string, string>;
    quantity?: number;
    minQuantity?: number;
    maxQuantity?: number;
    price?: string;
    ctaLabel?: string;
    showQuantity?: boolean;
    disabled?: boolean;
    className?: string;
  }>(),
  {
    groups: () => [],
    value: () => ({}),
    quantity: 1,
    minQuantity: 1,
    maxQuantity: 99,
    price: '',
    ctaLabel: 'Add to cart',
    showQuantity: true,
    disabled: false,
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'select', key: string, option: SkuOption, values: Record<string, string>): void;
  (e: 'quantity-change', quantity: number): void;
  (e: 'add', payload: { values: Record<string, string>; quantity: number }): void;
}>();

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

const qty = computed(() =>
  clamp(Number.isFinite(props.quantity) ? props.quantity : props.minQuantity, props.minQuantity, props.maxQuantity),
);
const missing = computed(() => props.groups.filter((group) => group.required !== false && !props.value[group.key]));
const ready = computed(() => missing.value.length === 0 && !props.disabled);

const isActive = (group: SkuGroup, option: SkuOption) => option.value === props.value[group.key];
const chosen = (group: SkuGroup) => group.options.find((option) => option.value === props.value[group.key]);

const select = (group: SkuGroup, option: SkuOption) => {
  if (props.disabled || option.disabled) return;
  emit('select', group.key, option, { ...props.value, [group.key]: option.value });
};

const setQty = (next: number) => {
  if (props.disabled) return;
  const bounded = clamp(next, props.minQuantity, props.maxQuantity);
  if (bounded !== qty.value) emit('quantity-change', bounded);
};

const optionClass = (group: SkuGroup, option: SkuOption) => {
  const layout = group.layout ?? 'chip';
  const active = isActive(group, option);
  const inert = props.disabled || option.disabled;
  if (layout === 'swatch') {
    return `h-9 w-9 rounded-full border-2 ${active ? 'border-indigo-600 ring-2 ring-indigo-100 dark:ring-indigo-950' : 'border-zinc-200 dark:border-zinc-700'} ${inert ? 'opacity-40' : ''}`;
  }
  if (layout === 'card') {
    return `flex flex-col items-center gap-1 rounded-lg border p-1.5 ${active ? 'border-indigo-600 ring-1 ring-indigo-200 dark:ring-indigo-900' : 'border-zinc-200 dark:border-zinc-700'} ${inert ? 'opacity-40' : ''}`;
  }
  return `rounded-full border px-3 py-1.5 text-[13px] ${active ? 'border-indigo-600 bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300' : 'border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300'} ${inert ? 'opacity-40' : ''}`;
};

const labelClass = (group: SkuGroup) => {
  const layout = group.layout ?? 'chip';
  if (layout === 'swatch') return 'sr-only';
  if (layout === 'card') return 'w-full truncate text-center text-[11px] text-zinc-700 dark:text-zinc-300';
  return '';
};
</script>
