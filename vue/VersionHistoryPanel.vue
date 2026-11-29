<script setup lang="ts">
import { ref, computed } from "vue";

export interface VersionEntry {
  id: string;
  author: string;
  avatarUrl?: string;
  initials?: string;
  time: string;
  summary?: string;
  current?: boolean;
}

interface Props {
  title?: string;
  versions?: VersionEntry[];
  selectedId?: string;
  restoreLabel?: string;
  emptyText?: string;
}
const props = withDefaults(defineProps<Props>(), {
  title: "Version history",
  versions: () => [],
  selectedId: undefined,
  restoreLabel: "Restore version",
  emptyText: "No versions yet — edits will appear here.",
});

const emit = defineEmits<{
  (e: "select", detail: { id: string }): void;
  (e: "restore", detail: { id: string }): void;
}>();

const selected = ref<string | undefined>(
  props.selectedId ?? props.versions.find((v) => v.current)?.id ?? props.versions[0]?.id
);

const current = computed(() =>
  selected.value ? props.versions.find((v) => v.id === selected.value) : undefined
);

const initialsOf = (entry: VersionEntry): string =>
  entry.initials ??
  entry.author
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

const select = (id: string) => {
  selected.value = id;
  emit("select", { id });
};
</script>

<template>
  <div data-version-history class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
    <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
      <span data-version-history-title class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{{ props.title }}</span>
      <span class="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">{{ props.versions.length }}</span>
    </div>

    <p
      v-if="props.versions.length === 0"
      data-version-history-empty
      class="px-4 py-6 text-center text-xs text-zinc-400 dark:text-zinc-500"
    >
      {{ props.emptyText }}
    </p>

    <div v-else class="grid md:grid-cols-[180px_1fr]">
      <div data-version-history-list class="space-y-1 border-b border-zinc-200 p-2 md:border-b-0 md:border-r dark:border-zinc-800">
        <button
          v-for="entry in props.versions"
          :key="entry.id"
          type="button"
          :data-version-row="entry.id"
          :aria-pressed="entry.id === selected"
          :class="['flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left',
            entry.id === selected
              ? 'bg-violet-50 text-zinc-900 dark:bg-violet-950/40 dark:text-zinc-50'
              : 'text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800']"
          @click="select(entry.id)"
        >
          <img
            v-if="entry.avatarUrl"
            :src="entry.avatarUrl"
            alt=""
            class="h-6 w-6 shrink-0 rounded-full bg-zinc-100 object-cover dark:bg-zinc-800"
          />
          <span
            v-else
            class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {{ initialsOf(entry) }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-xs font-medium">{{ entry.author }}</span>
            <span class="block truncate text-[10px] text-zinc-400 dark:text-zinc-500">{{ entry.time }}</span>
          </span>
          <span
            v-if="entry.current"
            class="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
          >
            Current
          </span>
        </button>
      </div>

      <div data-version-history-preview class="space-y-2 p-4">
        <template v-if="current">
          <p class="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            Preview · {{ current.author }} · {{ current.time }}
          </p>
          <p data-version-history-summary class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            {{ current.summary ?? 'No summary for this version.' }}
          </p>
        </template>
        <p v-else class="text-xs text-zinc-400 dark:text-zinc-500">Select a version to preview.</p>
        <button
          type="button"
          :data-version-history-restore="current?.id"
          :disabled="!current || !!current?.current"
          class="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white enabled:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          @click="current && emit('restore', { id: current.id })"
        >
          {{ props.restoreLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
