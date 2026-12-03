<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiIcon from "./UiIcon.vue";

interface Props {
  title?: string;
  downPayment?: number;
  annualIncome?: number;
  monthlyDebt?: number;
  interestRate?: number;
  termYears?: number;
  dtiRatio?: number;
  currency?: string;
  disclaimer?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: "Home affordability",
  downPayment: 100000,
  annualIncome: 120000,
  monthlyDebt: 500,
  interestRate: 6.5,
  termYears: 30,
  dtiRatio: 0.36,
  currency: "USD",
  disclaimer: "Estimates only. A lender will verify income, credit and assets.",
  primaryLabel: "Get pre-qualified",
  secondaryLabel: "Save preferences",
});

const emit = defineEmits<{
  (event: "change", downPayment: number, estimate: AffordabilityEstimate): void;
  (event: "edit"): void;
  (event: "primary", estimate: AffordabilityEstimate): void;
  (event: "secondary", estimate: AffordabilityEstimate): void;
}>();

interface AffordabilityEstimate {
  maxHomePrice: number;
  maxPayment: number;
  loanAmount: number;
  downPayment: number;
  downPercent: number;
}

const down = ref<number>(props.downPayment);

watch(
  () => props.downPayment,
  (value) => {
    down.value = value;
  }
);

const estimate = computed<AffordabilityEstimate>(() => {
  const downValue = Math.max(0, Number.isFinite(down.value) ? down.value : 0);
  const income = Math.max(0, Number.isFinite(props.annualIncome) ? props.annualIncome : 0);
  const debt = Math.max(0, Number.isFinite(props.monthlyDebt) ? props.monthlyDebt : 0);
  const months = Math.max(1, Math.round(props.termYears * 12));
  const monthlyRate = Math.max(0, props.interestRate) / 1200;
  const maxPayment = Math.max(0, (income / 12) * props.dtiRatio - debt);
  const loanAmount =
    monthlyRate === 0
      ? maxPayment * months
      : (maxPayment * (1 - Math.pow(1 + monthlyRate, -months))) / monthlyRate;
  const maxHomePrice = downValue + loanAmount;
  return {
    maxHomePrice: Math.round(maxHomePrice),
    maxPayment: Math.round(maxPayment),
    loanAmount: Math.round(loanAmount),
    downPayment: Math.round(downValue),
    downPercent: maxHomePrice > 0 ? Math.round((downValue / maxHomePrice) * 100) : 0,
  };
});

const formatMoney = (value: number): string => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: props.currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${Math.round(value).toLocaleString("en-US")}`;
  }
};

const rows = computed(() => [
  { key: "max-home-price", label: "Max home price", value: formatMoney(estimate.value.maxHomePrice), strong: true },
  { key: "max-payment", label: "Max monthly payment", value: `${formatMoney(estimate.value.maxPayment)}/mo`, strong: false },
  { key: "loan-amount", label: "Estimated loan", value: formatMoney(estimate.value.loanAmount), strong: false },
  {
    key: "down-percent",
    label: "Down payment",
    value: `${formatMoney(estimate.value.downPayment)} · ${estimate.value.downPercent}%`,
    strong: false,
  },
]);

const downDisplay = computed(() => down.value.toLocaleString("en-US"));

const handleInput = (event: Event) => {
  const target = event.target as HTMLInputElement | null;
  if (target) handleDown(target.value);
};

const handleDown = (raw: string) => {
  const next = Math.max(0, Number(raw.replace(/[^\d.]/g, "")) || 0);
  down.value = next;
  const fresh = {
    ...estimate.value,
  };
  // Recompute with the new value before emitting so listeners see fresh numbers.
  const months = Math.max(1, Math.round(props.termYears * 12));
  const monthlyRate = Math.max(0, props.interestRate) / 1200;
  const maxPayment = Math.max(0, (props.annualIncome / 12) * props.dtiRatio - props.monthlyDebt);
  const loanAmount =
    monthlyRate === 0
      ? maxPayment * months
      : (maxPayment * (1 - Math.pow(1 + monthlyRate, -months))) / monthlyRate;
  const maxHomePrice = next + loanAmount;
  fresh.maxHomePrice = Math.round(maxHomePrice);
  fresh.maxPayment = Math.round(maxPayment);
  fresh.loanAmount = Math.round(loanAmount);
  fresh.downPayment = Math.round(next);
  fresh.downPercent = maxHomePrice > 0 ? Math.round((next / maxHomePrice) * 100) : 0;
  emit("change", next, fresh);
};
</script>

<template>
  <section
    data-affordability
    class="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950"
  >
    <header class="flex items-start justify-between gap-3">
      <div>
        <h3 data-affordability-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {{ title }}
        </h3>
        <p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
          Based on your income, debts and {{ interestRate }}% rate over {{ termYears }} years
        </p>
      </div>
      <button
        type="button"
        data-affordability-edit
        class="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        @click="emit('edit')"
      >
        <UiIcon name="sliders" :size="12" />
        Edit
      </button>
    </header>

    <label class="mt-4 block">
      <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Down payment</span>
      <span
        class="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900"
      >
        <span aria-hidden="true" class="text-[13px] font-semibold text-zinc-400 dark:text-zinc-500">
          {{ currency === "USD" ? "$" : currency }}
        </span>
        <input
          data-affordability-input
          type="text"
          inputmode="numeric"
          :value="downDisplay"
          aria-label="Down payment"
          class="w-full bg-transparent text-[15px] font-semibold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50"
          @input="handleInput"
        />
      </span>
    </label>

    <div class="mt-4 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3.5 py-1 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div class="flex items-center justify-between py-2">
        <span class="text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          What you could afford
        </span>
        <span
          class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:bg-blue-950/50 dark:text-blue-300"
        >
          <UiIcon name="trending-up" :size="10" />
          {{ Math.round(dtiRatio * 100) }}% DTI
        </span>
      </div>
      <dl data-affordability-results class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div
          v-for="row in rows"
          :key="row.key"
          :data-affordability-row="row.key"
          class="flex items-baseline justify-between gap-3 py-2"
        >
          <dt class="text-[12px] text-zinc-500 dark:text-zinc-400">{{ row.label }}</dt>
          <dd
            class="text-right tabular-nums"
            :class="row.strong ? 'text-[15px] font-bold text-zinc-900 dark:text-zinc-50' : 'text-[12px] font-semibold text-zinc-700 dark:text-zinc-200'"
          >
            {{ row.value }}
          </dd>
        </div>
      </dl>
    </div>

    <div class="mt-4 grid gap-2 sm:grid-cols-2">
      <button
        type="button"
        data-affordability-primary
        class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
        @click="emit('primary', estimate)"
      >
        {{ primaryLabel }}
        <UiIcon name="arrow-right" :size="14" />
      </button>
      <button
        type="button"
        data-affordability-secondary
        class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2.5 text-[13px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        @click="emit('secondary', estimate)"
      >
        {{ secondaryLabel }}
      </button>
    </div>

    <p data-affordability-disclaimer class="mt-3 text-center text-[10px] leading-4 text-zinc-400 dark:text-zinc-500">
      {{ disclaimer }}
    </p>
  </section>
</template>

<script lang="ts">
export default { name: "AffordabilityCalculator" };
</script>