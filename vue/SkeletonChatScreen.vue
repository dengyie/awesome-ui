<script setup lang="ts">
import { computed } from "vue";

interface Props {
  variant?: "two-pane" | "thread" | "list";
  listRows?: number;
  threadRows?: number;
  animated?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  variant: "two-pane",
  listRows: 8,
  threadRows: 6,
  animated: true,
});

const BAR_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6"];
const barWidth = (index: number) => BAR_WIDTHS[index % BAR_WIDTHS.length];
const pulse = computed(() => (props.animated ? "animate-pulse" : ""));
const listIndexes = computed(() => Array.from({ length: props.listRows }, (_, i) => i));
const threadIndexes = computed(() => Array.from({ length: props.threadRows }, (_, i) => i));
</script>

<template>
  <div
    data-skeleton-chat
    :data-skeleton-chat-variant="props.variant"
    aria-hidden="true"
    class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
  >
    <div
      v-if="props.variant === 'two-pane' || props.variant === 'list'"
      :class="['overflow-hidden', props.variant === 'two-pane' ? 'md:w-56 md:border-r md:border-zinc-200 dark:md:border-zinc-800' : '']"
    >
      <div data-skeleton-chat-list class="divide-y divide-zinc-100 dark:divide-zinc-800">
        <div
          v-for="index in listIndexes"
          :key="index"
          :data-skeleton-chat-row="index"
          class="flex items-center gap-3 px-3 py-3"
        >
          <span :data-skeleton-avatar="''" :class="['h-8 w-8 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700', pulse]"></span>
          <span class="flex min-w-0 flex-1 flex-col gap-1.5">
            <span data-skeleton-bar :class="['h-2.5 w-1/3 rounded-full bg-zinc-200 dark:bg-zinc-700', pulse]"></span>
            <span data-skeleton-bar :class="['h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700', barWidth(index), pulse]"></span>
          </span>
        </div>
      </div>
    </div>
    <div v-if="props.variant === 'two-pane' || props.variant === 'thread'" class="flex-1">
      <div data-skeleton-chat-thread class="flex flex-col gap-4 px-3 py-4">
        <div
          v-for="index in threadIndexes"
          :key="index"
          :data-skeleton-chat-message="index"
          :class="['flex items-start gap-3', index % 2 === 1 ? 'flex-row-reverse' : '']"
        >
          <span :data-skeleton-avatar="''" :class="['h-8 w-8 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700', pulse]"></span>
          <span
            :class="['flex max-w-[70%] flex-col gap-1.5 rounded-2xl bg-zinc-100 px-3 py-2.5 dark:bg-zinc-800', index % 2 === 1 ? 'items-end' : 'items-stretch']"
          >
            <span data-skeleton-bar :class="['h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700', barWidth(index), pulse]"></span>
            <span data-skeleton-bar :class="['h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700', index % 3 === 0 ? 'w-1/2' : 'w-2/3', pulse]"></span>
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
