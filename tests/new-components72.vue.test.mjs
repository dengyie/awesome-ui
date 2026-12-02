/**
 * v3.18.0 batch — Vue SSR regression tests
 * ReviewPhotoGallery, LyricsSyncView, NowPlayingBar,
 * RadarTimelineScrubber, HabitStreakGrid, StoriesRail.
 * Interactive behavior is covered by the vanilla jsdom suite.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc';
import { renderToString } from '@vue/server-renderer';
import ts from 'typescript';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);
const vueModule = require('vue');

const compileChildSfc = (file) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n72-child' });
  const template = compileTemplate({
    id: 'n72-child',
    filename: file,
    source: descriptor.template.content,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.equal(template.errors.length, 0, `template errors in ${file}`);
  const cjs = ts.transpileModule(script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText.replace(/^export\s+\{[^}]*\};?\s*$/gm, '');
  const templateCode = template.code
    .replace(/^import\s*{([^}]*)}\s*from\s*["']vue["'];?/m, (_, bindings) => {
      const destructuring = bindings.replace(/\s*(\w+)\s+as\s+(\w+)\s*/g, ' $1: $2 ');
      return `const {${destructuring}} = vueMod;`;
    })
    .replace(/^export function render\(/m, 'function render(');
  const factory = new Function('vueMod', 'exports', `
    const require = (name) => (name === 'vue' ? vueMod : null);
    ${cjs}
    ${templateCode}
    return { default: exports.default, render };
  `);
  const childExports = {};
  const { default: child, render: childRender } = factory(vueModule, childExports);
  child.render = childRender;
  return child;
};

const UiIconComponent = compileChildSfc('UiIcon.vue');

const renderSfc = async (file, props) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n72' });
  const template = compileTemplate({
    id: 'n72',
    filename: file,
    source: descriptor.template.content,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.equal(template.errors.length, 0, `template errors in ${file}`);

  const cjs = ts.transpileModule(script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText.replace(/^export\s+\{[^}]*\};?\s*$/gm, '');
  const templateCode = template.code
    .replace(/^import\s*{([^}]*)}\s*from\s*["']vue["'];?/m, (_, bindings) => {
      const destructuring = bindings.replace(/\s*(\w+)\s+as\s+(\w+)/g, ' $1: $2 ');
      return `const {${destructuring}} = vueMod;`;
    })
    .replace(/^export function render\(/m, 'function render(');

  const factory = new Function('vueMod', 'exports', 'uiIconComponent', `
    const require = (name) => (name === 'vue' ? vueMod : name.endsWith('UiIcon.vue') ? { default: uiIconComponent } : null);
    ${cjs}
    ${templateCode}
    return { default: exports.default, render };
  `);
  const exportsShim = {};
  const { default: component, render } = factory(vueModule, exportsShim, UiIconComponent);
  component.render = render;

  const app = vueModule.createSSRApp(component, props);
  return renderToString(app);
};

const REVIEWS = [
  {
    id: 'r1',
    author: 'Maya Chen',
    date: '2 days ago',
    rating: 5,
    body: 'Soft cotton, true to size.',
    verified: true,
    helpful: 12,
    photos: [{ url: 'https://cdn.test/a.jpg', alt: 'Front view' }],
  },
  {
    id: 'r2',
    author: 'Iris Park',
    date: '1 week ago',
    rating: 4,
    body: 'Sleeves a touch long.',
    photos: [{ url: 'https://cdn.test/b.jpg' }, { url: 'https://cdn.test/c.jpg' }],
  },
  { id: 'r3', author: 'Noah Vale', date: '3 weeks ago', rating: 4, body: 'Great drape.' },
];

const LINES = [
  { time: 0, text: 'City lights on the window' },
  { time: 12, text: 'Every signal turning slow' },
  { time: 30, text: 'Neon after rain' },
];

test('vue — ReviewPhotoGallery derives the histogram and renders photo cards', async () => {
  const markup = await renderSfc('ReviewPhotoGallery.vue', { reviews: REVIEWS });

  assert.match(markup, /data-review-gallery/);
  assert.match(markup, /Customer reviews/);
  assert.match(markup, /3 reviews · 3 shown/);
  assert.match(markup, /data-review-average[^>]*>\s*4\.3/);
  assert.equal((markup.match(/data-review-dist-row=/g) || []).length, 5);
  assert.equal((markup.match(/data-review-card=/g) || []).length, 3);
  assert.equal((markup.match(/data-review-photo=/g) || []).length, 3);
  assert.match(markup, /data-review-bar="5"[^>]*style="width:50%/);
  assert.match(markup, /data-review-bar="4"[^>]*style="width:100%/);
  assert.match(markup, /Verified/);
  assert.match(markup, /Front view/);
  assert.doesNotMatch(markup, /data-review-clear/);
});

test('vue — ReviewPhotoGallery filters by rating and falls back to an empty state', async () => {
  const filtered = await renderSfc('ReviewPhotoGallery.vue', { reviews: REVIEWS, filter: 4, count: 3 });
  assert.match(filtered, /3 reviews · 2 shown/);
  assert.match(filtered, /data-review-clear/);
  assert.match(filtered, /Clear 4★/);
  assert.equal((filtered.match(/data-review-card=/g) || []).length, 2);
  assert.match(filtered, /data-review-dist-row="4"[^>]*aria-pressed="true"/);

  const none = await renderSfc('ReviewPhotoGallery.vue', { reviews: REVIEWS, filter: 1 });
  assert.match(none, /data-review-empty/);
  assert.equal((none.match(/data-review-card=/g) || []).length, 0);
});

test('vue — ReviewPhotoGallery accepts an explicit distribution', async () => {
  const markup = await renderSfc('ReviewPhotoGallery.vue', {
    reviews: [],
    rating: 4.6,
    count: 40,
    distribution: [
      { stars: 5, count: 30 },
      { stars: 4, count: 10 },
    ],
  });
  assert.match(markup, /40 reviews · 0 shown/);
  assert.match(markup, /data-review-bar="5"[^>]*style="width:100%/);
  assert.match(markup, /data-review-bar="4"[^>]*style="width:33%/);
  assert.match(markup, /data-review-empty/);
});

test('vue — LyricsSyncView follows the playhead and exposes a seekable line list', async () => {
  const markup = await renderSfc('LyricsSyncView.vue', {
    title: 'Neon after rain',
    artist: 'Mira Sol',
    lines: LINES,
    time: 20,
  });

  assert.match(markup, /data-lyrics-view/);
  assert.match(markup, /Neon after rain/);
  assert.match(markup, /Mira Sol/);
  assert.equal((markup.match(/data-lyrics-line=/g) || []).length, 3);
  assert.equal((markup.match(/data-lyrics-active="true"/g) || []).length, 1);
  assert.match(markup, /data-lyrics-line="1"[^>]*aria-current="true"/);
  assert.match(markup, /data-lyrics-elapsed[^>]*>0:20</);
  assert.match(markup, /data-lyrics-duration[^>]*>0:30</);
});

test('vue — LyricsSyncView clamps activeIndex and renders nothing without lines', async () => {
  const clamped = await renderSfc('LyricsSyncView.vue', {
    title: 'T',
    artist: 'A',
    lines: LINES,
    activeIndex: 9,
  });
  assert.match(clamped, /data-lyrics-line="2"[^>]*data-lyrics-active="true"/);
  assert.match(clamped, /data-lyrics-elapsed[^>]*>0:30</);

  const empty = await renderSfc('LyricsSyncView.vue', { title: 'T', artist: 'A', lines: [] });
  assert.doesNotMatch(empty, /data-lyrics-view/);

  const cover = await renderSfc('LyricsSyncView.vue', {
    title: 'T',
    artist: 'A',
    lines: LINES,
    cover: 'https://cdn.test/art.jpg',
  });
  assert.match(cover, /src="https:\/\/cdn\.test\/art\.jpg"/);
});

test('vue — NowPlayingBar exposes transport state and clamps the seek bar', async () => {
  const markup = await renderSfc('NowPlayingBar.vue', {
    title: 'Neon after rain',
    artist: 'Mira Sol',
    playing: true,
    position: 60,
    duration: 240,
    liked: true,
    queueCount: 120,
  });

  assert.match(markup, /data-now-playing[\s>]/);
  assert.match(markup, /data-now-playing-title[^>]*>Neon after rain</);
  assert.match(markup, /data-now-playing-artist[^>]*>Mira Sol</);
  assert.match(markup, /data-now-playing-elapsed[^>]*>1:00</);
  assert.match(markup, /data-now-playing-duration[^>]*>4:00</);
  assert.match(markup, /data-now-playing-progress[^>]*width:25%/);
  assert.match(markup, /data-now-playing-action="pause"/);
  assert.match(markup, /aria-pressed="true"/);
  assert.match(markup, /99\+/);
  assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('vue — NowPlayingBar degrades safely without a duration', async () => {
  const bare = await renderSfc('NowPlayingBar.vue', { title: 'Untitled', artist: 'Unknown', position: 40 });
  assert.match(bare, /data-now-playing-action="play"/);
  assert.match(bare, /data-now-playing-elapsed[^>]*>0:40</);
  assert.doesNotMatch(bare, /width:NaN|width:Infinity/);
});

test('vue — RadarTimelineScrubber labels the active frame and renders the legend', async () => {
  const frames = ['11:00', '11:15', '11:30', '11:45', '12:00'];
  const markup = await renderSfc('RadarTimelineScrubber.vue', {
    frames,
    index: 2,
    range: '12h',
    legend: [
      { label: 'Storm', color: '#7c3aed' },
      { label: 'Drizzle', color: '#38bdf8' },
    ],
  });

  assert.match(markup, /data-radar-timeline/);
  assert.match(markup, /data-radar-frame-label[^>]*>11:30</);
  assert.match(markup, /3\/5/);
  assert.equal((markup.match(/data-radar-tick=/g) || []).length, 5);
  assert.equal((markup.match(/data-radar-range=/g) || []).length, 2);
  assert.match(markup, /data-radar-range="12h"[^>]*aria-pressed="true"/);
  assert.match(markup, /Storm/);
  assert.match(markup, /#38bdf8/);
});

test('vue — RadarTimelineScrubber clamps indexes and guards empty frames', async () => {
  const clamped = await renderSfc('RadarTimelineScrubber.vue', { frames: ['a', 'b', 'c'], index: 42 });
  assert.match(clamped, /data-radar-frame-label[^>]*>c</);
  assert.match(clamped, /3\/3/);

  const empty = await renderSfc('RadarTimelineScrubber.vue', { frames: [] });
  assert.doesNotMatch(empty, /data-radar-timeline/);
});

test('vue — HabitStreakGrid clamps levels and shows streak and best', async () => {
  const cells = [
    { date: '2026-11-24', level: 0 },
    { date: '2026-11-25', level: 2 },
    { date: '2026-11-26', level: 9 },
    { date: '2026-11-27', level: -3, note: 'skipped' },
    { date: '2026-11-28', level: 4 },
  ];
  const markup = await renderSfc('HabitStreakGrid.vue', {
    cells,
    label: 'Morning run',
    streak: 12,
    best: 21,
  });

  assert.match(markup, /data-habit-grid/);
  assert.match(markup, /Morning run/);
  assert.match(markup, /5 days tracked/);
  assert.equal((markup.match(/data-habit-cell=/g) || []).length, 5);
  assert.match(markup, /data-habit-cell="2026-11-26"[^>]*data-habit-level="4"/);
  assert.match(markup, /data-habit-cell="2026-11-27"[^>]*data-habit-level="0"/);
  assert.match(markup, /data-habit-streak="12"/);
  assert.match(markup, /12-day streak/);
  assert.match(markup, /Best 21 days/);
  assert.match(markup, /data-habit-legend/);
});

test('vue — HabitStreakGrid can hide decoration and skips empty grids', async () => {
  const bare = await renderSfc('HabitStreakGrid.vue', {
    cells: [{ date: '2026-11-30', level: 3 }],
    legend: false,
  });
  assert.doesNotMatch(bare, /data-habit-legend/);
  assert.doesNotMatch(bare, /data-habit-streak/);
  assert.doesNotMatch(bare, /data-habit-best/);

  const empty = await renderSfc('HabitStreakGrid.vue', { cells: [] });
  assert.doesNotMatch(empty, /data-habit-grid/);
});

test('vue — StoriesRail distinguishes unseen, seen, live and the add tile', async () => {
  const items = [
    { id: 's1', name: 'Maya Chen' },
    { id: 's2', name: 'Iris', seen: true, avatar: 'https://cdn.test/i.jpg' },
    { id: 's3', name: 'Noah Vale', live: true },
  ];
  const markup = await renderSfc('StoriesRail.vue', { items, heading: 'Following' });

  assert.match(markup, /data-stories-rail/);
  assert.match(markup, /Following/);
  assert.match(markup, /data-story-add/);
  assert.match(markup, /Your story/);
  assert.equal((markup.match(/data-story-item=/g) || []).length, 3);
  assert.equal((markup.match(/data-story-seen="true"/g) || []).length, 1);
  assert.equal((markup.match(/data-story-seen="false"/g) || []).length, 2);
  assert.match(markup, /from-fuchsia-500 via-rose-500 to-amber-400/);
  assert.match(markup, />\s*Live\s*</);
  assert.match(markup, /MC/);
});

test('vue — StoriesRail can hide the add tile and render nothing when empty', async () => {
  const stays = await renderSfc('StoriesRail.vue', { items: [], showAdd: true, addLabel: 'Post' });
  assert.match(stays, /data-story-add/);
  assert.match(stays, /Post/);
  assert.equal((stays.match(/data-story-item=/g) || []).length, 0);

  const empty = await renderSfc('StoriesRail.vue', { items: [], showAdd: false });
  assert.doesNotMatch(empty, /data-stories-rail/);

  const noAdd = await renderSfc('StoriesRail.vue', {
    items: [{ id: 's1', name: 'Solo' }],
    showAdd: false,
    heading: '',
  });
  assert.doesNotMatch(noAdd, /data-story-add/);
  assert.doesNotMatch(noAdd, /data-stories-heading/);
});
