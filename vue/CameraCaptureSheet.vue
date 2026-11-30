<template>
  <div
    v-if="open"
    data-camera-sheet
    role="dialog"
    aria-modal="true"
    :aria-label="title"
    :class="['fixed inset-0 z-50 flex flex-col bg-zinc-950 text-white', className]"
  >
    <div data-camera-topbar class="flex items-center justify-between px-4 py-3">
      <button
        type="button"
        data-camera-close
        aria-label="Close camera"
        class="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
        @click="emit('close')"
      >
        <UiIcon name="x" :size="20" />
      </button>
      <p data-camera-title class="text-sm font-semibold tracking-wide">{{ title }}</p>
      <div class="flex items-center gap-1">
        <button
          type="button"
          data-camera-flash
          :data-camera-flash-state="flash"
          :aria-label="`Flash ${flash}`"
          :aria-pressed="flash !== 'off'"
          :class="[
            'rounded-full p-2 transition-colors',
            flash === 'off' ? 'text-zinc-300 hover:text-white' : 'bg-white/15 text-amber-300 hover:text-amber-200',
          ]"
          @click="emit('flash-toggle', NEXT_FLASH[flash])"
        >
          <UiIcon name="zap" :size="18" />
        </button>
        <button
          type="button"
          data-camera-filter
          aria-label="Filters"
          class="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white"
          @click="emit('filter')"
        >
          <UiIcon name="sparkles" :size="18" />
        </button>
        <button
          type="button"
          data-camera-auto
          aria-label="Auto capture"
          :aria-pressed="autoDetect"
          :class="[
            'rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors',
            autoDetect ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400 hover:text-white',
          ]"
          @click="emit('auto-toggle', !autoDetect)"
        >
          Auto
        </button>
      </div>
    </div>

    <div class="relative flex flex-1 items-center justify-center px-5">
      <div
        data-camera-viewfinder
        class="relative aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-b from-zinc-800 via-zinc-900 to-black"
      >
        <slot>
          <span
            aria-hidden="true"
            class="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.10),transparent_60%)]"
          />
        </slot>
        <div
          data-camera-frame
          :data-camera-frame-active="autoDetect ? 'true' : 'false'"
          aria-hidden="true"
          :class="['absolute inset-6 transition-opacity', autoDetect ? 'opacity-100' : 'opacity-0']"
        >
          <span class="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-2 border-t-2 border-blue-400" />
          <span class="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-2 border-t-2 border-blue-400" />
          <span class="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-2 border-l-2 border-blue-400" />
          <span class="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-2 border-r-2 border-blue-400" />
        </div>
        <p data-camera-hint class="absolute inset-x-6 bottom-4 text-center text-[11px] leading-4 text-white/70">
          {{ hint }}
        </p>
      </div>
    </div>

    <div data-camera-modes class="flex justify-center gap-1 px-4 pt-3">
      <button
        v-for="entry in modes"
        :key="entry.id"
        type="button"
        :data-camera-mode="entry.id"
        :data-camera-mode-active="entry.id === mode ? 'true' : 'false'"
        :aria-pressed="entry.id === mode"
        :class="[
          'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors',
          entry.id === mode ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white',
        ]"
        @click="emit('mode-change', entry.id)"
      >
        <UiIcon v-if="entry.icon" :name="entry.icon" :size="14" />
        {{ entry.label }}
      </button>
    </div>

    <div class="flex items-center justify-between px-8 pb-8 pt-4">
      <button
        type="button"
        data-camera-gallery
        aria-label="Open gallery"
        class="h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-white/5"
        @click="emit('gallery')"
      >
        <img v-if="galleryImage" :src="galleryImage" alt="" class="h-full w-full object-cover" />
        <span v-else class="flex h-full w-full items-center justify-center text-zinc-500">
          <UiIcon name="image" :size="18" />
        </span>
      </button>

      <button
        type="button"
        data-camera-shutter
        aria-label="Take picture"
        class="group relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-white/85 transition-transform active:scale-95"
        @click="emit('capture')"
      >
        <span class="h-[58px] w-[58px] rounded-full bg-white transition-colors group-active:bg-zinc-200" />
      </button>

      <span aria-hidden="true" class="h-11 w-11" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount } from 'vue';
import UiIcon, { type IconName } from './UiIcon.vue';

interface CameraCaptureMode {
  id: string;
  label: string;
  icon?: IconName;
}

const NEXT_FLASH: Record<'off' | 'on' | 'auto', 'off' | 'on' | 'auto'> = { off: 'on', on: 'auto', auto: 'off' };

const props = withDefaults(
  defineProps<{
    open?: boolean;
    title?: string;
    modes?: CameraCaptureMode[];
    mode?: string;
    flash?: 'off' | 'on' | 'auto';
    autoDetect?: boolean;
    hint?: string;
    galleryImage?: string;
    className?: string;
  }>(),
  {
    open: true,
    title: 'Scan document',
    // Inline literal: defineProps() defaults are hoisted out of setup() and
    // therefore cannot reference module-scope locals.
    modes: () => [
      { id: 'scan', label: 'Scan', icon: 'image' as IconName },
      { id: 'photo', label: 'Photo', icon: 'sparkles' as IconName },
      { id: 'video', label: 'Video', icon: 'zap' as IconName },
    ],
    mode: 'scan',
    flash: 'off',
    autoDetect: true,
    hint: 'Align the document inside the frame',
    galleryImage: '',
    className: '',
  },
);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'flash-toggle', next: 'off' | 'on' | 'auto'): void;
  (e: 'filter'): void;
  (e: 'auto-toggle', next: boolean): void;
  (e: 'mode-change', id: string): void;
  (e: 'capture'): void;
  (e: 'gallery'): void;
}>();

const onKey = (event: KeyboardEvent) => {
  if (!props.open || event.key !== 'Escape') return;
  event.preventDefault();
  emit('close');
};

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', onKey);
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
}
</script>
