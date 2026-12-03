<script setup lang="ts">
import { computed } from "vue";
import UiIcon from "./UiIcon.vue";

interface RewardMilestone {
  id: string;
  label: string;
  description?: string;
  threshold: number;
  claimed?: boolean;
}

interface Props {
  title?: string;
  subtitle?: string;
  progress: number;
  target: number;
  rewards: RewardMilestone[];
  claimLabel?: string;
  claimedLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  title: "Season pass",
  subtitle: undefined,
  claimLabel: "Claim",
  claimedLabel: "Claimed",
});

const emit = defineEmits<{
  (event: "claim", reward: RewardMilestone): void;
  (event: "select", reward: RewardMilestone): void;
}>();

const safeTarget = computed(() => Math.max(1, props.target));
const pct = computed(() => Math.max(0, Math.min(100, Math.round((props.progress / safeTarget.value) * 100))));
const remaining = computed(() => Math.max(0, safeTarget.value - props.progress));
const milestones = computed(() => props.rewards.slice().sort((a, b) => a.threshold - b.threshold));

const stateOf = (reward: RewardMilestone): "claimed" | "unlocked" | "locked" => {
  if (reward.claimed) return "claimed";
  return props.progress >= reward.threshold ? "unlocked" : "locked";
};

const formatInt = (value: number): string => value.toLocaleString("en-US");
</script>

<template>
  <section
    data-reward-track
    class="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
  >
    <header class="flex items-start justify-between gap-3">
      <div>
        <h3 data-reward-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {{ title }}
        </h3>
        <p v-if="subtitle" class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{{ subtitle }}</p>
      </div>
      <span
        data-reward-progress-label
        class="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-violet-600 dark:bg-violet-950/50 dark:text-violet-300"
      >
        {{ formatInt(progress) }} / {{ formatInt(target) }} XP
      </span>
    </header>

    <div class="mt-3">
      <div
        data-reward-bar
        role="progressbar"
        :aria-valuemin="0"
        :aria-valuemax="safeTarget"
        :aria-valuenow="Math.min(progress, safeTarget)"
        :aria-label="`${title} progress`"
        class="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800"
      >
        <span
          class="block h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-[width] duration-300"
          :style="{ width: `${pct}%` }"
        />
      </div>
      <div class="mt-1 flex justify-between text-[9px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
        <span>{{ pct }}% complete</span>
        <span>{{ formatInt(remaining) }} XP to go</span>
      </div>
    </div>

    <ol data-reward-list class="mt-3 space-y-1">
      <li
        v-for="reward in milestones"
        :key="reward.id"
        :data-reward-item="reward.id"
        :data-reward-state="stateOf(reward)"
        class="flex items-center gap-2.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900"
      >
        <span
          aria-hidden="true"
          class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
          :class="stateOf(reward) === 'claimed'
            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
            : stateOf(reward) === 'unlocked'
              ? 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300'
              : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'"
        >
          <UiIcon :name="stateOf(reward) === 'claimed' ? 'check' : stateOf(reward) === 'unlocked' ? 'star' : 'lock'" :size="15" />
        </span>
        <button type="button" data-reward-name class="min-w-0 flex-1 text-left" @click="emit('select', reward)">
          <span
            class="block truncate text-[12px] font-medium"
            :class="stateOf(reward) === 'locked' ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-800 dark:text-zinc-100'"
          >
            {{ reward.label }}
          </span>
          <span class="mt-0.5 block truncate text-[10px] text-zinc-400 dark:text-zinc-500">
            {{ reward.description || `${formatInt(reward.threshold)} XP` }}
          </span>
        </button>
        <span
          v-if="stateOf(reward) === 'claimed'"
          data-reward-claimed
          class="shrink-0 text-[10px] font-semibold text-emerald-500 dark:text-emerald-400"
        >
          {{ claimedLabel }}
        </span>
        <button
          v-else-if="stateOf(reward) === 'unlocked'"
          type="button"
          :data-reward-claim="reward.id"
          class="shrink-0 rounded-full bg-violet-600 px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
          @click="emit('claim', reward)"
        >
          {{ claimLabel }}
        </button>
        <span
          v-else
          data-reward-threshold
          class="shrink-0 text-[10px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500"
        >
          {{ formatInt(reward.threshold) }} XP
        </span>
      </li>
    </ol>
  </section>
</template>

<script lang="ts">
export default { name: "RewardTrack" };
</script>