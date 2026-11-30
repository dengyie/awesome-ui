<template>
  <div
    v-if="open"
    data-action-sheet
    class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm"
    :class="className"
    role="dialog"
    aria-modal="true"
    :aria-label="title || 'Actions'"
    @click="handleCancel"
  >
    <div
      class="w-full max-w-md rounded-t-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900"
      @click.stop
    >
      <span
        data-sheet-handle
        aria-hidden="true"
        class="mx-auto mt-2 block h-1 w-9 rounded-full bg-zinc-300 dark:bg-zinc-600"
      />

      <div
        v-if="meta || title || description"
        class="border-b border-zinc-100 px-4 pb-3 pt-2 dark:border-zinc-800"
      >
        <p v-if="meta" data-sheet-meta class="text-[11px] text-zinc-400 dark:text-zinc-500">{{ meta }}</p>
        <h2 v-if="title" class="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          {{ description }}
        </p>
      </div>

      <div v-if="actions.length" data-sheet-actions>
        <button
          v-for="(action, index) in actions"
          :key="action.id"
          type="button"
          :data-action-sheet-action="action.id"
          :data-sheet-tone="action.tone === 'danger' ? 'danger' : 'default'"
          :disabled="action.disabled"
          class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500"
          :class="[
            index > 0 ? 'border-t border-zinc-100 dark:border-zinc-800' : '',
            action.tone === 'danger'
              ? 'text-rose-500 hover:bg-rose-50/70 dark:text-rose-400 dark:hover:bg-rose-950/30'
              : 'text-zinc-800 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/60',
            action.disabled ? 'cursor-not-allowed opacity-40' : '',
          ]"
          @click="!action.disabled && handleAction(action.id)"
        >
          <span class="min-w-0">
            <span class="block font-medium">{{ action.label }}</span>
            <span
              v-if="action.hint"
              class="mt-0.5 block text-[11px] font-normal text-zinc-400 dark:text-zinc-500"
            >
              {{ action.hint }}
            </span>
          </span>
          <UiIcon
            v-if="action.icon"
            :name="action.icon"
            :size="17"
            :class="action.tone === 'danger' ? 'text-rose-500 dark:text-rose-400' : 'text-zinc-400 dark:text-zinc-500'"
          />
        </button>
      </div>

      <div
        v-if="footer.length"
        data-sheet-footer
        class="flex items-center gap-2 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800"
      >
        <button
          v-for="item in footer"
          :key="item.id"
          type="button"
          :data-action-sheet-footer-action="item.id"
          class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900"
          :class="
            item.variant === 'primary'
              ? 'bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:ring-indigo-500'
              : 'border border-zinc-200 text-zinc-700 hover:bg-zinc-50 focus-visible:ring-indigo-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
          "
          @click="handleAction(item.id)"
        >
          <UiIcon v-if="item.icon" :name="item.icon" :size="14" />
          {{ item.label }}
        </button>
      </div>

      <div class="border-t border-zinc-100 p-2 dark:border-zinc-800">
        <button
          type="button"
          data-action-sheet-cancel
          class="w-full rounded-xl px-4 py-2.5 text-[13px] font-semibold text-zinc-500 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/60"
          @click="handleCancel"
        >
          {{ cancelText }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue';
import UiIcon from './UiIcon.vue';

interface SheetAction {
  id: string;
  label: string;
  icon?: string;
  hint?: string;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

interface FooterAction {
  id: string;
  label: string;
  icon?: string;
  variant?: 'primary' | 'secondary';
}

const props = withDefaults(
  defineProps<{
    open?: boolean;
    meta?: string;
    title?: string;
    description?: string;
    actions?: SheetAction[];
    footer?: FooterAction[];
    cancelText?: string;
    className?: string;
  }>(),
  {
    open: false,
    meta: '',
    title: '',
    description: '',
    actions: () => [],
    footer: () => [],
    cancelText: 'Cancel',
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'action', id: string): void;
  (e: 'cancel'): void;
}>();

const handleAction = (id: string) => emit('action', id);
const handleCancel = () => emit('cancel');

const onKey = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    emit('cancel');
  }
};

const bindKey = (open: boolean) => {
  if (typeof document === 'undefined') return;
  document.removeEventListener('keydown', onKey);
  if (open) document.addEventListener('keydown', onKey);
};

watch(() => props.open, bindKey, { immediate: true });
onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.removeEventListener('keydown', onKey);
});
</script>
