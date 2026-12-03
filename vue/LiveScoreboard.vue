<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";

interface ScoreTeam {
  name: string;
  short?: string;
  color?: string;
}

interface ScoreEvent {
  id: string;
  minute: string;
  text: string;
  team?: "home" | "away" | "neutral";
}

type ScoreStatus = "live" | "final" | "scheduled" | "paused";

interface Props {
  home: ScoreTeam;
  away: ScoreTeam;
  homeScore: number;
  awayScore: number;
  clock?: string;
  period?: string;
  status?: ScoreStatus;
  competition?: string;
  events?: ScoreEvent[];
  venue?: string;
  emptyText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  clock: undefined,
  period: undefined,
  status: "live",
  competition: undefined,
  events: () => [],
  venue: undefined,
  emptyText: "No match events yet.",
});

const emit = defineEmits<{
  (event: "event-click", item: ScoreEvent): void;
}>();

const STATUS_META: Record<ScoreStatus, { label: string; pill: string; dot: string }> = {
  live: {
    label: "Live",
    pill: "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400",
    dot: "bg-rose-500",
  },
  paused: {
    label: "Half-time",
    pill: "bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  final: {
    label: "Final",
    pill: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    dot: "bg-zinc-400",
  },
  scheduled: {
    label: "Scheduled",
    pill: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
    dot: "bg-blue-500",
  },
};

const meta = computed(() => STATUS_META[props.status]);
const clockLine = computed(() => [props.clock, props.period].filter(Boolean).join(" · "));

const teamInitials = (team: ScoreTeam): string =>
  team.short || team.name.split(/\s+/).map((part) => part.charAt(0)).join("").slice(0, 3).toUpperCase();

const toneOf = (event: ScoreEvent): string =>
  event.team === "home" ? "bg-blue-500" : event.team === "away" ? "bg-rose-500" : "bg-zinc-300 dark:bg-zinc-600";
</script>

<template>
  <section
    data-live-scoreboard
    :data-score-status="status"
    class="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
  >
    <header class="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
      <span
        data-score-competition
        class="truncate text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500"
      >
        {{ competition || "Match centre" }}
      </span>
      <span
        data-score-status
        class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
        :class="meta.pill"
      >
        <span aria-hidden="true" class="h-1.5 w-1.5 rounded-full" :class="[meta.dot, status === 'live' ? 'animate-pulse' : '']" />
        {{ meta.label }}
      </span>
    </header>

    <div data-score-board class="flex items-center gap-3 px-4 py-4">
      <div class="flex min-w-0 flex-1 flex-col items-center gap-1.5 sm:items-start">
        <span
          aria-hidden="true"
          class="flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
          :style="{ backgroundColor: home.color || '#2563eb' }"
        >
          {{ teamInitials(home) }}
        </span>
        <span class="max-w-full truncate text-center text-[12px] font-semibold text-zinc-800 dark:text-zinc-100 sm:text-left">
          {{ home.name }}
        </span>
      </div>

      <div class="shrink-0 text-center">
        <p data-score-line class="text-4xl font-bold leading-none tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">
          {{ homeScore }}<span class="mx-1.5 text-zinc-300 dark:text-zinc-600">–</span>{{ awayScore }}
        </p>
        <p
          v-if="clockLine"
          data-score-clock
          class="mt-1.5 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400"
        >
          {{ clockLine }}
        </p>
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-center gap-1.5 sm:items-end">
        <span
          aria-hidden="true"
          class="flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm"
          :style="{ backgroundColor: away.color || '#e11d48' }"
        >
          {{ teamInitials(away) }}
        </span>
        <span class="max-w-full truncate text-center text-[12px] font-semibold text-zinc-800 dark:text-zinc-100 sm:text-right">
          {{ away.name }}
        </span>
      </div>
    </div>

    <div class="border-t border-zinc-100 dark:border-zinc-800">
      <div class="flex items-center gap-1.5 px-4 pt-2.5">
        <UiIcon name="clock" :size="11" class="text-zinc-400" />
        <span class="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">Match feed</span>
      </div>
      <p v-if="events.length === 0" data-score-empty class="px-4 py-4 text-[11px] text-zinc-400 dark:text-zinc-500">
        {{ emptyText }}
      </p>
      <ol v-else data-score-events class="max-h-52 overflow-y-auto px-2 py-2">
        <li v-for="item in events" :key="item.id">
          <button
            type="button"
            :data-score-event="item.id"
            class="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
            @click="emit('event-click', item)"
          >
            <span data-score-minute class="w-9 shrink-0 pt-0.5 text-right text-[10px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">
              {{ item.minute }}
            </span>
            <span aria-hidden="true" class="mt-1 h-2 w-2 shrink-0 rounded-full" :class="toneOf(item)" />
            <span class="min-w-0 flex-1 text-[11px] leading-4 text-zinc-600 dark:text-zinc-300">{{ item.text }}</span>
          </button>
        </li>
      </ol>
    </div>

    <footer
      v-if="venue"
      data-score-venue
      class="border-t border-zinc-100 px-4 py-2 text-[10px] text-zinc-400 dark:border-zinc-800 dark:text-zinc-500"
    >
      {{ venue }}
    </footer>
  </section>
</template>

<script lang="ts">
export default { name: "LiveScoreboard" };
</script>