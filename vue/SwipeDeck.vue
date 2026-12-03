<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from "vue";
import UiIcon from "./UiIcon.vue";

interface SwipeCard {
  id: string;
  name: string;
  age?: number;
  subtitle?: string;
  image?: string;
  bio?: string;
  meta?: string[];
  verified?: boolean;
}

type SwipeDirection = "left" | "right" | "up";

interface Props {
  cards: SwipeCard[];
  index?: number;
  emptyText?: string;
  passLabel?: string;
  superLabel?: string;
  likeLabel?: string;
}

const props = withDefaults(defineProps<Props>(), {
  index: undefined,
  emptyText: "You're all caught up. Check back later for new profiles.",
  passLabel: "Pass",
  superLabel: "Super like",
  likeLabel: "Like",
});

const emit = defineEmits<{
  (event: "swipe", card: SwipeCard, direction: SwipeDirection): void;
  (event: "action", action: "pass" | "like" | "superlike", card: SwipeCard): void;
  (event: "index-change", index: number): void;
}>();

const internal = ref(0);

watch(
  () => props.index,
  () => {
    if (props.index === undefined) internal.value = 0;
  }
);

const current = computed(() => Math.max(0, Math.min(props.index ?? internal.value, props.cards.length)));
const card = computed(() => props.cards[current.value]);
const behind = computed(() => props.cards[current.value + 1]);

const initialOf = (name: string): string => (name.trim().charAt(0) || "?").toUpperCase();

const ACTION_DIRECTION: Record<"pass" | "like" | "superlike", SwipeDirection> = {
  pass: "left",
  like: "right",
  superlike: "up",
};

const act = (action: "pass" | "like" | "superlike") => {
  const target = card.value;
  if (!target) return;
  emit("action", action, target);
  emit("swipe", target, ACTION_DIRECTION[action]);
  const next = current.value + 1;
  if (props.index === undefined) internal.value = next;
  emit("index-change", next);
};

const onKey = (event: KeyboardEvent) => {
  if (!card.value) return;
  if (event.key === "ArrowLeft") act("pass");
  else if (event.key === "ArrowRight") act("like");
  else if (event.key === "ArrowUp") act("superlike");
};

onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <section
    v-if="card"
    data-swipe-deck
    class="select-none"
  >
    <div class="relative h-[380px]">
      <article
        v-if="behind"
        aria-hidden="true"
        data-swipe-card-behind
        class="absolute inset-x-4 top-2 h-full origin-bottom scale-[0.96] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 opacity-70 dark:border-zinc-800 dark:bg-zinc-900"
      >
        <img v-if="behind.image" :src="behind.image" alt="" class="h-full w-full object-cover" />
        <div
          v-else
          class="flex h-full items-center justify-center bg-gradient-to-br from-blue-500 to-violet-600 text-5xl font-bold text-white/80"
        >
          {{ initialOf(behind.name) }}
        </div>
      </article>

      <article
        :data-swipe-card="card.id"
        class="absolute inset-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
      >
        <img v-if="card.image" :src="card.image" :alt="card.name" draggable="false" class="h-full w-full object-cover" />
        <div
          v-else
          class="flex h-full items-center justify-center bg-gradient-to-br from-blue-500 to-violet-600 text-6xl font-bold text-white/80"
        >
          {{ initialOf(card.name) }}
        </div>
        <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-16 text-white">
          <p data-swipe-name class="flex items-center gap-1.5 text-xl font-bold tracking-tight">
            {{ card.name }}
            <span v-if="typeof card.age === 'number'" class="font-normal text-white/80">{{ card.age }}</span>
            <span
              v-if="card.verified"
              data-swipe-verified
              class="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-medium backdrop-blur"
            >
              <UiIcon name="check" :size="9" />
              Verified
            </span>
          </p>
          <p v-if="card.subtitle" class="mt-0.5 text-[12px] text-white/80">{{ card.subtitle }}</p>
          <p v-if="card.bio" class="mt-1.5 line-clamp-2 text-[11px] leading-4 text-white/75">{{ card.bio }}</p>
          <div v-if="card.meta" data-swipe-meta class="mt-2 flex flex-wrap gap-1">
            <span
              v-for="tag in card.meta"
              :key="tag"
              class="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-medium backdrop-blur"
            >
              {{ tag }}
            </span>
          </div>
        </div>
      </article>
    </div>

    <div data-swipe-actions class="mt-4 flex items-center justify-center gap-3">
      <button
        type="button"
        data-swipe-action="pass"
        :aria-label="passLabel"
        :title="passLabel"
        class="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm transition-transform hover:scale-105 hover:text-rose-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
        @click="act('pass')"
      >
        <UiIcon name="x" :size="20" />
      </button>
      <button
        type="button"
        data-swipe-action="superlike"
        :aria-label="superLabel"
        :title="superLabel"
        class="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-amber-500 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900"
        @click="act('superlike')"
      >
        <UiIcon name="star" :size="18" />
      </button>
      <button
        type="button"
        data-swipe-action="like"
        :aria-label="likeLabel"
        :title="likeLabel"
        class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition-transform hover:scale-105 hover:bg-blue-700"
        @click="act('like')"
      >
        <UiIcon name="check" :size="22" />
      </button>
    </div>

    <p data-swipe-counter class="mt-2 text-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">
      {{ current + 1 }} / {{ cards.length }}
    </p>
  </section>
  <section
    v-else
    data-swipe-deck
    data-swipe-empty
    class="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-950"
  >
    <span
      aria-hidden="true"
      class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500"
    >
      <UiIcon name="users" :size="22" />
    </span>
    <p class="mt-3 text-[13px] font-medium text-zinc-600 dark:text-zinc-300">{{ emptyText }}</p>
  </section>
</template>

<script lang="ts">
export default { name: "SwipeDeck" };
</script>