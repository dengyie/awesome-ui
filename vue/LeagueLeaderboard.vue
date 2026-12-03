<script setup lang="ts">
import UiIcon from "./UiIcon.vue";

interface LeaderboardRow {
  id: string;
  name: string;
  points: number;
  avatar?: string;
  you?: boolean;
}

interface Props {
  title?: string;
  rows: LeaderboardRow[];
  promotionCount?: number;
  demotionCount?: number;
  qualifierText?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: "League",
  promotionCount: 0,
  demotionCount: 0,
  qualifierText: undefined,
});

const emit = defineEmits<{
  (event: "select", row: LeaderboardRow): void;
}>();

const MEDALS = ["text-amber-500", "text-zinc-400", "text-amber-700"];

const initialOf = (name: string): string => (name.trim().charAt(0) || "?").toUpperCase();

const formatPoints = (points: number): string => points.toLocaleString("en-US");

const zoneOf = (index: number, length: number): "promote" | "demote" | "" => {
  if (props.promotionCount > 0 && index < props.promotionCount) return "promote";
  if (props.demotionCount > 0 && index >= length - props.demotionCount) return "demote";
  return "";
};
</script>

<template>
  <section
    data-league-leaderboard
    class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
  >
    <header class="flex items-center justify-between">
      <h3 data-league-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {{ title }}
      </h3>
      <span
        class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
      >
        <UiIcon name="zap" :size="10" />
        Weekly
      </span>
    </header>

    <p
      v-if="qualifierText"
      data-league-qualifier
      class="mt-2 rounded-xl bg-zinc-50 px-3 py-2 text-[11px] leading-4 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400"
    >
      {{ qualifierText }}
    </p>

    <ol data-league-rows class="mt-3">
      <li
        v-for="(row, index) in rows"
        :key="row.id"
        :data-league-row="row.id"
        :data-league-you="row.you ? '' : undefined"
        class="flex items-center gap-2.5 rounded-xl py-1.5 pl-1 pr-2"
        :class="row.you ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''"
      >
        <span
          aria-hidden="true"
          class="w-6 shrink-0 text-center text-[13px] font-bold tabular-nums"
          :class="index < 3 ? MEDALS[index] : 'text-zinc-400 dark:text-zinc-500'"
        >
          {{ index + 1 }}
        </span>
        <img v-if="row.avatar" :src="row.avatar" alt="" class="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-zinc-700" />
        <span
          v-else
          aria-hidden="true"
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300"
        >
          {{ initialOf(row.name) }}
        </span>
        <button
          type="button"
          data-league-name
          class="min-w-0 flex-1 truncate text-left text-[12px] font-medium"
          :class="row.you ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-zinc-700 dark:text-zinc-200'"
          @click="emit('select', row)"
        >
          {{ row.name }}
          <span v-if="row.you" class="ml-1 text-[9px] font-semibold text-emerald-500">You</span>
        </button>
        <span data-league-points class="shrink-0 text-[11px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">
          {{ formatPoints(row.points) }} XP
        </span>
        <span
          v-if="zoneOf(index, rows.length) === 'promote'"
          data-league-zone="promote"
          class="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
        >
          <UiIcon name="arrow-up" :size="9" />
          Promote
        </span>
        <span
          v-else-if="zoneOf(index, rows.length) === 'demote'"
          data-league-zone="demote"
          class="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-500 dark:bg-rose-950/60 dark:text-rose-400"
        >
          <UiIcon name="arrow-down" :size="9" />
          Demo
        </span>
      </li>
    </ol>

    <p
      v-if="promotionCount > 0 || demotionCount > 0"
      data-league-legend
      class="mt-2 border-t border-zinc-100 pt-2 text-[10px] leading-4 text-zinc-400 dark:border-zinc-800 dark:text-zinc-500"
    >
      <span v-if="promotionCount > 0" class="text-emerald-500">↑ top {{ promotionCount }}</span>
      <template v-if="promotionCount > 0 && demotionCount > 0"> · </template>
      <span v-if="demotionCount > 0" class="text-rose-400">↓ bottom {{ demotionCount }}</span>
      move after the weekly reset.
    </p>
  </section>
</template>

<script lang="ts">
export default { name: "LeagueLeaderboard" };
</script>