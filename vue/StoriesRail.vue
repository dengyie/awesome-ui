<template>
  <section v-if="items.length || showAdd" data-stories-rail class="min-w-0" :class="className">
    <h3 v-if="heading" data-stories-heading class="px-0.5 text-[12px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
      {{ heading }}
    </h3>

    <div class="mt-2 flex gap-3 overflow-x-auto pb-1">
      <button
        v-if="showAdd"
        type="button"
        data-story-add
        class="group flex w-16 shrink-0 flex-col items-center gap-1.5"
        @click="emit('add')"
      >
        <span
          class="relative flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-zinc-300 text-zinc-400 transition-colors group-hover:border-zinc-400 group-hover:text-zinc-600 dark:border-zinc-700 dark:text-zinc-500"
        >
          <UiIcon name="plus" :size="18" />
        </span>
        <span class="w-16 truncate text-center text-[10px] text-zinc-500 dark:text-zinc-400">{{ addLabel }}</span>
      </button>

      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        :data-story-item="item.id"
        :data-story-seen="item.seen ? 'true' : 'false'"
        class="group flex w-16 shrink-0 flex-col items-center gap-1.5"
        @click="emit('select', item)"
      >
        <span
          data-story-ring
          class="relative flex h-14 w-14 items-center justify-center rounded-full p-[2.5px]"
          :class="item.seen ? 'bg-zinc-200 dark:bg-zinc-700' : 'bg-gradient-to-tr from-fuchsia-500 via-rose-500 to-amber-400'"
        >
          <span class="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white p-[2px] dark:bg-zinc-950">
            <img v-if="item.avatar" :src="item.avatar" alt="" class="h-full w-full rounded-full object-cover" loading="lazy" />
            <span
              v-else
              aria-hidden="true"
              class="flex h-full w-full items-center justify-center rounded-full text-[12px] font-semibold"
              :class="
                item.seen
                  ? 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
              "
            >
              {{ initialsOf(item.name) }}
            </span>
          </span>
          <span
            v-if="item.live"
            class="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wide text-white ring-2 ring-white dark:ring-zinc-950"
          >
            Live
          </span>
        </span>
        <span
          class="w-16 truncate text-center text-[10px]"
          :class="item.seen ? 'text-zinc-400 dark:text-zinc-500' : 'font-medium text-zinc-700 dark:text-zinc-200'"
        >
          {{ item.name }}
        </span>
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import UiIcon from './UiIcon.vue';

export interface StoryItem {
  id: string;
  name: string;
  avatar?: string;
  seen?: boolean;
  live?: boolean;
}

withDefaults(
  defineProps<{
    items: StoryItem[];
    heading?: string;
    addLabel?: string;
    showAdd?: boolean;
    className?: string;
  }>(),
  {
    heading: 'Stories',
    addLabel: 'Your story',
    showAdd: true,
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'select', item: StoryItem): void;
  (e: 'add'): void;
}>();

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || '?';
</script>
