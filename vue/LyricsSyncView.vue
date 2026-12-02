<template>
  <section
    v-if="lines.length"
    data-lyrics-view
    class="grid gap-5 rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950 p-5 text-white sm:grid-cols-[190px_minmax(0,1fr)]"
    :class="className"
  >
    <div class="min-w-0">
      <div
        data-lyrics-cover
        class="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400 shadow-lg"
      >
        <img v-if="cover" :src="cover" :alt="title + ' cover'" class="h-full w-full object-cover" loading="lazy" />
        <svg
          v-else
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          :stroke-width="1.4"
          aria-hidden="true"
          class="absolute inset-0 m-auto h-16 w-16 text-white/70"
        >
          <path d="M9 18V6l10-2v12" stroke-linecap="round" stroke-linejoin="round" />
          <circle cx="6.5" cy="18" r="2.5" />
          <circle cx="16.5" cy="16" r="2.5" />
        </svg>
      </div>
      <div class="mt-3">
        <p data-lyrics-title class="truncate text-sm font-semibold">{{ title }}</p>
        <p data-lyrics-artist class="truncate text-[11px] text-white/60">{{ artist }}</p>
      </div>
      <div class="mt-3 flex items-center justify-between text-[10px] tabular-nums text-white/50">
        <span data-lyrics-elapsed>{{ mmss(elapsed) }}</span>
        <span data-lyrics-duration>{{ mmss(total) }}</span>
      </div>
      <div aria-hidden="true" class="mt-1 h-1 overflow-hidden rounded-full bg-white/15">
        <span data-lyrics-progress class="block h-full rounded-full bg-white/80" :style="{ width: progress + '%' }" />
      </div>
    </div>

    <div class="relative min-w-0">
      <ol data-lyrics-lines class="max-h-[300px] space-y-1 overflow-y-auto pr-1">
        <li v-for="(line, index) in lines" :key="line.time + '-' + index">
          <button
            type="button"
            :data-lyrics-line="index"
            :data-lyrics-active="index === active ? 'true' : undefined"
            :aria-current="index === active ? 'true' : undefined"
            class="flex w-full items-baseline gap-3 rounded-lg px-2 py-1.5 text-left transition-colors"
            :class="lineClass(index)"
            @click="emit('seek', line.time, index)"
          >
            <span class="w-8 shrink-0 text-[9px] tabular-nums" :class="index === active ? 'text-white/60' : 'text-white/25'">
              {{ mmss(line.time) }}
            </span>
            <span class="min-w-0 text-[13px] leading-6" :class="index === active ? 'font-semibold' : 'font-normal'">
              {{ line.text }}
            </span>
            <UiIcon v-if="index === active" name="mic" :size="12" class="ml-auto shrink-0 text-white/60" />
          </button>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';

interface LyricLine {
  time: number;
  text: string;
}

const props = withDefaults(
  defineProps<{
    title: string;
    artist: string;
    lines: LyricLine[];
    cover?: string;
    activeIndex?: number;
    time?: number;
    duration?: number;
    className?: string;
  }>(),
  {
    cover: '',
    time: 0,
    className: '',
  },
);

const emit = defineEmits<{ (e: 'seek', time: number, index: number): void }>();

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const mmss = (seconds: number) => {
  const totalSeconds = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return Math.floor(totalSeconds / 60) + ':' + String(totalSeconds % 60).padStart(2, '0');
};

const active = computed(() => {
  if (typeof props.activeIndex === 'number') {
    return clamp(Math.round(props.activeIndex), 0, Math.max(0, props.lines.length - 1));
  }
  return props.lines.reduce((last, line, index) => (line.time <= props.time ? index : last), 0);
});

const total = computed(() =>
  props.duration && props.duration > 0 ? props.duration : props.lines[props.lines.length - 1]?.time ?? 0,
);

const elapsed = computed(() =>
  typeof props.activeIndex === 'number' ? props.lines[active.value]?.time ?? 0 : clamp(props.time, 0, total.value),
);

const progress = computed(() =>
  total.value > 0 ? clamp((elapsed.value / total.value) * 100, 0, 100) : 0,
);

const lineClass = (index: number) => {
  if (index === active.value) return 'bg-white/10 text-white';
  if (index < active.value) return 'text-white/45 hover:bg-white/5';
  return 'text-white/30 hover:bg-white/5 hover:text-white/60';
};
</script>
