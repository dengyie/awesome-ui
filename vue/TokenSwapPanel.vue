<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiIcon from "./UiIcon.vue";

interface SwapToken {
  symbol: string;
  name?: string;
}

interface SwapSource {
  id: string;
  label: string;
  checked?: boolean;
}

interface Props {
  fromToken?: SwapToken;
  toToken?: SwapToken;
  rate?: number;
  feePercent?: number;
  fromAmount?: number;
  balance?: number;
  sources?: SwapSource[];
  title?: string;
  ctaLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  fromToken: () => ({ symbol: "ETH", name: "Ethereum" }),
  toToken: () => ({ symbol: "USDC", name: "USD Coin" }),
  rate: 3245.5,
  feePercent: 0.1,
  fromAmount: 0,
  sources: () => [],
  title: "Swap",
  ctaLabel: "Review swap",
});

const emit = defineEmits<{
  (event: "change", fromAmount: number, toAmount: number): void;
  (event: "select-token", side: "from" | "to"): void;
  (event: "swap"): void;
  (event: "submit", payload: { fromAmount: number; toAmount: number; rate: number }): void;
  (event: "source-change", id: string, checked: boolean): void;
}>();

const amount = ref<number>(props.fromAmount);

watch(
  () => props.fromAmount,
  (value) => {
    amount.value = value;
  }
);

const toAmount = computed(() =>
  Math.max(0, amount.value * Math.max(0, props.rate) * (1 - Math.max(0, props.feePercent) / 100))
);

const feeAmount = computed(() => Math.max(0, amount.value * Math.max(0, props.rate)) * (Math.max(0, props.feePercent) / 100));

const formatAmount = (value: number, maxDigits = 6): string =>
  Number.isFinite(value) ? value.toLocaleString("en-US", { maximumFractionDigits: maxDigits }) : "0";

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement | null;
  if (!target) return;
  const next = Math.max(0, Number(target.value.replace(/[^\d.]/g, "")) || 0);
  amount.value = next;
  emit(
    "change",
    next,
    Math.max(0, next * Math.max(0, props.rate) * (1 - Math.max(0, props.feePercent) / 100))
  );
};

const submit = () => {
  emit("submit", { fromAmount: amount.value, toAmount: toAmount.value, rate: props.rate });
};
</script>

<template>
  <section
    data-token-swap
    class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
  >
    <header class="flex items-center justify-between">
      <h3 data-swap-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {{ title }}
      </h3>
      <span
        data-swap-fee-badge
        class="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium tabular-nums text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
      >
        {{ feePercent }}% fee
      </span>
    </header>

    <div class="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div class="flex items-center justify-between gap-2">
        <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You pay</span>
        <span
          v-if="typeof balance === 'number'"
          data-swap-balance
          class="text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500"
        >
          Balance {{ formatAmount(balance, 2) }} {{ fromToken.symbol }}
        </span>
      </div>
      <div class="mt-1.5 flex items-center gap-2">
        <input
          data-swap-input="from"
          type="text"
          inputmode="decimal"
          :value="amount ? String(amount) : ''"
          placeholder="0.00"
          :aria-label="`Amount of ${fromToken.symbol} to pay`"
          class="min-w-0 flex-1 bg-transparent text-2xl font-bold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-300 dark:text-zinc-50 dark:placeholder:text-zinc-700"
          @input="handleInput"
        />
        <button
          type="button"
          data-swap-token="from"
          :aria-label="`Change pay token, ${fromToken.symbol}`"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          @click="emit('select-token', 'from')"
        >
          <span
            aria-hidden="true"
            class="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white"
          >
            {{ fromToken.symbol.slice(0, 1) }}
          </span>
          {{ fromToken.symbol }}
          <UiIcon name="chevron-down" :size="12" />
        </button>
      </div>
      <p v-if="fromToken.name" class="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">{{ fromToken.name }}</p>
    </div>

    <div class="relative flex justify-center">
      <button
        type="button"
        data-swap-flip
        aria-label="Flip swap direction"
        class="absolute -top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
        @click="emit('swap')"
      >
        <UiIcon name="arrow-down" :size="14" />
      </button>
    </div>

    <div class="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
      <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You receive</span>
      <div class="mt-1.5 flex items-center gap-2">
        <output
          data-swap-output
          class="min-w-0 flex-1 truncate text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50"
        >
          {{ amount ? formatAmount(toAmount) : "0.00" }}
        </output>
        <button
          type="button"
          data-swap-token="to"
          :aria-label="`Change receive token, ${toToken.symbol}`"
          class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          @click="emit('select-token', 'to')"
        >
          <span
            aria-hidden="true"
            class="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[9px] font-bold text-white"
          >
            {{ toToken.symbol.slice(0, 1) }}
          </span>
          {{ toToken.symbol }}
          <UiIcon name="chevron-down" :size="12" />
        </button>
      </div>
      <p v-if="toToken.name" class="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">{{ toToken.name }}</p>
    </div>

    <div v-if="sources.length" data-swap-sources class="mt-3 flex flex-wrap items-center gap-1.5">
      <span class="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">Pay from</span>
      <button
        v-for="source in sources"
        :key="source.id"
        type="button"
        :data-swap-source="source.id"
        :aria-pressed="Boolean(source.checked)"
        class="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium transition-colors"
        :class="source.checked
          ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400/60 dark:bg-blue-950/40 dark:text-blue-300'
          : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'"
        @click="emit('source-change', source.id, !source.checked)"
      >
        <span
          aria-hidden="true"
          class="flex h-3 w-3 items-center justify-center rounded-[3px] border"
          :class="source.checked ? 'border-blue-500 bg-blue-500 text-white' : 'border-zinc-300 dark:border-zinc-600'"
        >
          <UiIcon v-if="source.checked" name="check" :size="9" />
        </span>
        {{ source.label }}
      </button>
    </div>

    <dl class="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
      <div class="flex items-center justify-between">
        <dt class="text-[11px] text-zinc-500 dark:text-zinc-400">Rate</dt>
        <dd data-swap-rate class="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">
          1 {{ fromToken.symbol }} = {{ formatAmount(rate, 2) }} {{ toToken.symbol }}
        </dd>
      </div>
      <div class="flex items-center justify-between">
        <dt class="text-[11px] text-zinc-500 dark:text-zinc-400">Fee ({{ feePercent }}%)</dt>
        <dd data-swap-fee class="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">
          {{ formatAmount(feeAmount, 4) }} {{ toToken.symbol }}
        </dd>
      </div>
    </dl>

    <button
      type="button"
      data-swap-submit
      class="mt-3 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
      @click="submit"
    >
      {{ ctaLabel }}
    </button>
  </section>
</template>

<script lang="ts">
export default { name: "TokenSwapPanel" };
</script>