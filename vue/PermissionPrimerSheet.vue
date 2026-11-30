<template>
  <div
    v-if="open"
    data-primer-sheet
    :data-primer-variant="variant"
    :data-primer-permission="permission"
    :class="[
      'fixed inset-0 z-50 flex',
      variant === 'centered' ? 'items-center justify-center p-4' : 'items-end justify-center sm:items-center sm:p-4',
      className,
    ]"
  >
    <button
      type="button"
      aria-label="Dismiss"
      data-primer-scrim
      class="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
      @click="emit('dismiss', remember)"
    />
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="primer-title"
      :class="[
        'relative w-full max-w-sm bg-white text-center shadow-xl dark:bg-zinc-900',
        variant === 'centered' ? 'rounded-2xl p-6' : 'rounded-t-3xl p-6 sm:rounded-3xl',
      ]"
    >
      <span
        v-if="variant === 'sheet'"
        aria-hidden="true"
        class="mx-auto mb-4 block h-1 w-9 rounded-full bg-zinc-200 dark:bg-zinc-700"
      />
      <div
        data-primer-hero
        :class="['mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-3xl', palette.disc]"
      >
        <slot name="hero">
          <UiIcon :name="icon" :size="30" />
        </slot>
      </div>
      <h3 id="primer-title" data-primer-title class="text-base font-semibold text-zinc-900 dark:text-zinc-50">
        {{ heading }}
      </h3>
      <p
        data-primer-description
        class="mx-auto mt-1.5 max-w-[19rem] text-[13px] leading-5 text-zinc-500 dark:text-zinc-400"
      >
        {{ body }}
      </p>

      <ul v-if="benefits.length" data-primer-benefits class="mx-auto mt-4 space-y-2 text-left">
        <li
          v-for="benefit in benefits"
          :key="benefit"
          class="flex items-start gap-2 text-[13px] leading-5 text-zinc-600 dark:text-zinc-300"
        >
          <UiIcon name="check-circle" :size="16" class="mt-0.5 shrink-0 text-emerald-500" />
          <span>{{ benefit }}</span>
        </li>
      </ul>

      <label
        v-if="showDontAskAgain"
        data-primer-checkbox-row
        class="mt-4 flex cursor-pointer items-center justify-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400"
      >
        <input
          type="checkbox"
          data-primer-checkbox
          :checked="remember"
          class="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-600 dark:bg-zinc-800"
          @change="onCheckboxChange"
        />
        Don&rsquo;t ask again
      </label>

      <div class="mt-5 space-y-2">
        <button
          type="button"
          data-primer-allow
          :class="[
            'w-full rounded-full px-4 py-3 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900',
            palette.solid,
          ]"
          @click="emit('allow', remember)"
        >
          {{ allowLabel }}
        </button>
        <button
          type="button"
          data-primer-dismiss
          class="w-full rounded-full border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          @click="emit('dismiss', remember)"
        >
          {{ dismissLabel }}
        </button>
      </div>

      <p
        v-if="footnote"
        data-primer-footnote
        class="mt-3 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500"
      >
        {{ footnote }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import UiIcon, { type IconName } from './UiIcon.vue';

type Tone = 'indigo' | 'emerald' | 'amber' | 'rose';

const props = withDefaults(
  defineProps<{
    open?: boolean;
    permission?: string;
    title?: string;
    description?: string;
    benefits?: string[];
    icon?: IconName;
    tone?: Tone;
    variant?: 'sheet' | 'centered';
    allowLabel?: string;
    dismissLabel?: string;
    showDontAskAgain?: boolean;
    dontAskAgain?: boolean;
    footnote?: string;
    className?: string;
  }>(),
  {
    open: true,
    permission: 'Notifications',
    title: '',
    description: '',
    benefits: () => [],
    icon: 'bell',
    tone: 'indigo',
    variant: 'sheet',
    allowLabel: 'Allow',
    dismissLabel: 'Not now',
    showDontAskAgain: false,
    dontAskAgain: undefined,
    footnote: 'You can change this any time in Settings.',
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'allow', dontAskAgain: boolean): void;
  (e: 'dismiss', dontAskAgain: boolean): void;
  (e: 'dont-ask-again-change', checked: boolean): void;
}>();

const TONES: Record<Tone, { disc: string; solid: string }> = {
  indigo: {
    disc: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
    solid: 'bg-indigo-600 hover:bg-indigo-500 focus-visible:ring-indigo-400',
  },
  emerald: {
    disc: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    solid: 'bg-emerald-600 hover:bg-emerald-500 focus-visible:ring-emerald-400',
  },
  amber: {
    disc: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
    solid: 'bg-amber-500 hover:bg-amber-400 focus-visible:ring-amber-300',
  },
  rose: {
    disc: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
    solid: 'bg-rose-600 hover:bg-rose-500 focus-visible:ring-rose-400',
  },
};

const palette = computed(() => TONES[props.tone] ?? TONES.indigo);
const heading = computed(() => props.title || `Allow ${props.permission}?`);
const body = computed(
  () =>
    props.description ||
    `We only use ${props.permission.toLowerCase()} while you are using the app, and never share it with third parties.`,
);

const remember = ref(Boolean(props.dontAskAgain));
watch(
  () => props.dontAskAgain,
  (next) => {
    if (next !== undefined) remember.value = next;
  },
);

const toggle = (checked: boolean) => {
  remember.value = checked;
  emit('dont-ask-again-change', checked);
};

// Keep the DOM cast out of the template: SSR compiles template expressions
// verbatim, so `$event.target as HTMLInputElement` would survive as TS syntax.
const onCheckboxChange = (event: Event) => {
  toggle(Boolean((event.target as HTMLInputElement | null)?.checked));
};

const onKey = (event: KeyboardEvent) => {
  if (!props.open || event.key !== 'Escape') return;
  event.preventDefault();
  emit('dismiss', remember.value);
};

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', onKey);
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
</script>
