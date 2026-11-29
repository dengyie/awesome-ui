<script setup lang="ts">
import { ref, computed } from "vue";

export interface InsightSource {
  id: string;
  name: string;
  paused?: boolean;
}

export interface InsightSuggestion {
  id: string;
  sourceId: string;
  sourceName?: string;
  rawExcerpt: string;
  insight: string;
  confidence?: number;
}

type InsightAction = "accept" | "idea" | "insight" | "delete";

interface Props {
  title?: string;
  sources?: InsightSource[];
  suggestions?: InsightSuggestion[];
  creditUsage?: { used: number; total: number };
  acceptLabel?: string;
  ideaLabel?: string;
  insightLabel?: string;
  deleteLabel?: string;
  addSourceLabel?: string;
  pausedLabel?: string;
}
const props = withDefaults(defineProps<Props>(), {
  title: "Autopilot review",
  sources: () => [],
  suggestions: () => [],
  creditUsage: undefined,
  acceptLabel: "Looks good",
  ideaLabel: "Make idea",
  insightLabel: "Move insight",
  deleteLabel: "Delete",
  addSourceLabel: "Add source",
  pausedLabel: "Paused",
});

const emit = defineEmits<{
  (e: "action", detail: { id: string; action: InsightAction }): void;
  (e: "source-toggle", detail: { id: string }): void;
  (e: "source-add"): void;
}>();

const acted = ref<Record<string, InsightAction>>({});
const paused = ref<Record<string, boolean>>({});

const pending = computed(() => props.suggestions.filter((s) => !acted.value[s.id]));
const routed = computed(() =>
  props.suggestions.filter((s) => acted.value[s.id] && acted.value[s.id] !== "delete")
);

const ROUTED_LABEL: Record<InsightAction, string> = {
  accept: "Accepted",
  idea: "Routed to ideas",
  insight: "Moved to insights",
  delete: "Deleted",
};

const act = (id: string, action: InsightAction) => {
  acted.value[id] = action;
  emit("action", { id, action });
};

const toggleSource = (id: string) => {
  paused.value[id] = !paused.value[id];
  emit("source-toggle", { id });
};
</script>

<template>
  <div data-insight-review-queue class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
    <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <span data-insight-review-title class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{{ props.title }}</span>
      <span
        v-if="props.creditUsage"
        data-insight-review-credit
        class="font-mono text-[11px] text-zinc-500 dark:text-zinc-400"
      >
        Credit usage {{ props.creditUsage.used }}/{{ props.creditUsage.total }}
      </span>
    </div>

    <div class="grid gap-3 p-4 md:grid-cols-[150px_1fr]">
      <div data-insight-review-sources class="space-y-1.5 border-zinc-200 md:border-r md:pr-3 dark:border-zinc-800">
        <button
          v-for="source in props.sources"
          :key="source.id"
          type="button"
          :data-insight-review-source="source.id"
          class="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800"
          @click="toggleSource(source.id)"
        >
          <span class="truncate">{{ source.name }}</span>
          <span
            :class="['ml-1 shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium',
              (paused[source.id] ?? source.paused)
                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400']"
          >
            {{ (paused[source.id] ?? source.paused) ? props.pausedLabel : 'Active' }}
          </span>
        </button>
        <button
          type="button"
          data-insight-review-source-add
          class="w-full rounded-md border border-dashed border-zinc-300 px-2 py-1.5 text-left text-xs text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          @click="emit('source-add')"
        >
          + {{ props.addSourceLabel }}
        </button>
      </div>

      <div data-insight-review-list class="space-y-3">
        <div
          v-for="suggestion in pending"
          :key="suggestion.id"
          :data-insight-review-row="suggestion.id"
          class="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700"
        >
          <div class="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <div class="flex-1 rounded-md bg-zinc-50 px-2.5 py-2 dark:bg-zinc-800/70">
              <p class="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                {{ suggestion.sourceName ?? (props.sources.find((s) => s.id === suggestion.sourceId) || {}).name ?? 'Source' }}
              </p>
              <p data-insight-review-raw class="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{{ suggestion.rawExcerpt }}</p>
            </div>
            <span aria-hidden="true" class="hidden self-center text-zinc-400 sm:block">→</span>
            <div class="flex-1 rounded-md border border-violet-200 bg-violet-50/60 px-2.5 py-2 dark:border-violet-900/60 dark:bg-violet-950/30">
              <p class="text-[10px] font-medium uppercase tracking-wide text-violet-500 dark:text-violet-300">
                AI insight{{ typeof suggestion.confidence === 'number' ? ` · ${suggestion.confidence}%` : '' }}
              </p>
              <p data-insight-review-insight class="mt-1 text-xs text-zinc-700 dark:text-zinc-200">{{ suggestion.insight }}</p>
            </div>
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              :data-insight-review-act="suggestion.id"
              data-insight-review-action="accept"
              class="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
              @click="act(suggestion.id, 'accept')"
            >
              ✓ {{ props.acceptLabel }}
            </button>
            <button
              type="button"
              :data-insight-review-act="suggestion.id"
              data-insight-review-action="idea"
              class="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              @click="act(suggestion.id, 'idea')"
            >
              {{ props.ideaLabel }}
            </button>
            <button
              type="button"
              :data-insight-review-act="suggestion.id"
              data-insight-review-action="insight"
              class="rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              @click="act(suggestion.id, 'insight')"
            >
              {{ props.insightLabel }}
            </button>
            <button
              type="button"
              :data-insight-review-act="suggestion.id"
              data-insight-review-action="delete"
              class="rounded-full px-3 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              @click="act(suggestion.id, 'delete')"
            >
              {{ props.deleteLabel }}
            </button>
          </div>
        </div>

        <div
          v-for="suggestion in routed"
          :key="suggestion.id"
          :data-insight-review-done="suggestion.id"
          class="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50/60 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-800/40"
        >
          <span class="truncate text-xs text-zinc-500 dark:text-zinc-400">{{ suggestion.insight }}</span>
          <span
            :data-insight-review-state="suggestion.id"
            class="ml-2 shrink-0 text-[10px] font-medium text-emerald-600 dark:text-emerald-400"
          >
            {{ ROUTED_LABEL[acted[suggestion.id]] }}
          </span>
        </div>

        <p
          v-if="pending.length === 0"
          data-insight-review-empty
          class="py-4 text-center text-xs text-zinc-400 dark:text-zinc-500"
        >
          All caught up — nothing left to review.
        </p>
      </div>
    </div>
  </div>
</template>
