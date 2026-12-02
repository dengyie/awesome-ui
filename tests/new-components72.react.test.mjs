/**
 * v3.18.0 batch — React SSR smoke tests
 * ReviewPhotoGallery, LyricsSyncView, NowPlayingBar,
 * RadarTimelineScrubber, HabitStreakGrid, StoriesRail.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cacheDir = join(here, 'node_modules', '.cache-components');
mkdirSync(cacheDir, { recursive: true });

const transpile = (file) => {
  const source = readFileSync(join(root, 'react', file), 'utf8');
  return ts
    .transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.React,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/from ["']\.\/UiIcon["']/g, 'from "./UiIcon.mjs"');
};

writeFileSync(join(cacheDir, 'UiIcon.mjs'), transpile('UiIcon.tsx'));

const load = async (file) => {
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n72.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;
const html = (el) => renderToStaticMarkup(el);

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
    photos: [
      { url: 'https://cdn.test/b.jpg' },
      { url: 'https://cdn.test/c.jpg' },
    ],
  },
  { id: 'r3', author: 'Noah Vale', date: '3 weeks ago', rating: 4, body: 'Great drape.' },
];

const LINES = [
  { time: 0, text: 'City lights on the window' },
  { time: 12, text: 'Every signal turning slow' },
  { time: 30, text: 'Neon after rain' },
];

test('react — ReviewPhotoGallery derives the histogram, photos and filter state', async () => {
  const { ReviewPhotoGallery } = await load('ReviewPhotoGallery.tsx');
  const markup = html(h(ReviewPhotoGallery, { reviews: REVIEWS }));

  assert.match(markup, /data-review-gallery/);
  assert.match(markup, /Customer reviews/);
  assert.match(markup, /3 reviews · 3 shown/);
  assert.match(markup, /data-review-average[^>]*>4\.3</);
  assert.equal((markup.match(/data-review-dist-row=/g) || []).length, 5);
  assert.equal((markup.match(/data-review-card=/g) || []).length, 3);
  assert.equal((markup.match(/data-review-photo=/g) || []).length, 3);
  assert.equal((markup.match(/data-review-bar="5"[^>]*style="width:50%"/g) || []).length, 1);
  assert.match(markup, /data-review-bar="4"[^>]*style="width:100%"/);
  assert.match(markup, /Verified/);
  assert.match(markup, /Front view/);
  assert.doesNotMatch(markup, /data-review-clear/);
});

test('react — ReviewPhotoGallery narrows to a rating and shows an empty state', async () => {
  const { ReviewPhotoGallery } = await load('ReviewPhotoGallery.tsx');
  const filtered = html(h(ReviewPhotoGallery, { reviews: REVIEWS, filter: 4, count: 3 }));
  assert.match(filtered, /3 reviews · 2 shown/);
  assert.match(filtered, /data-review-clear/);
  assert.match(filtered, /Clear 4★/);
  assert.equal((filtered.match(/data-review-card=/g) || []).length, 2);
  assert.match(filtered, /data-review-dist-row="4" aria-pressed="true"/);

  const none = html(h(ReviewPhotoGallery, { reviews: REVIEWS, filter: 1 }));
  assert.match(none, /data-review-empty/);
  assert.match(none, /No reviews match this rating yet\./);
  assert.equal((none.match(/data-review-card=/g) || []).length, 0);
});

test('react — ReviewPhotoGallery accepts an explicit distribution and empty reviews', async () => {
  const { ReviewPhotoGallery } = await load('ReviewPhotoGallery.tsx');
  const given = html(
    h(ReviewPhotoGallery, {
      reviews: [],
      rating: 4.6,
      count: 40,
      distribution: [
        { stars: 5, count: 30 },
        { stars: 4, count: 10 },
      ],
    })
  );
  assert.match(given, /40 reviews · 0 shown/);
  assert.match(given, /data-review-bar="5"[^>]*style="width:100%"/);
  assert.match(given, /data-review-bar="4"[^>]*style="width:33%"/);
  assert.match(given, /data-review-empty/);
});

test('react — LyricsSyncView highlights the line matching the playhead', async () => {
  const { LyricsSyncView } = await load('LyricsSyncView.tsx');
  const markup = html(
    h(LyricsSyncView, { title: 'Neon after rain', artist: 'Mira Sol', lines: LINES, time: 20 })
  );

  assert.match(markup, /data-lyrics-view/);
  assert.match(markup, /data-lyrics-title[^>]*>Neon after rain</);
  assert.match(markup, /data-lyrics-artist[^>]*>Mira Sol</);
  assert.equal((markup.match(/data-lyrics-line=/g) || []).length, 3);
  assert.match(markup, /data-lyrics-active="true"/);
  assert.equal((markup.match(/data-lyrics-active=/g) || []).length, 1);
  assert.match(markup, /data-lyrics-line="1"[^>]*aria-current="true"/);
  assert.match(markup, /data-lyrics-elapsed="true">0:20</);
  assert.match(markup, /data-lyrics-duration="true">0:30</);
  assert.match(markup, /data-lyrics-progress[^>]*width:66\.66666666666666%/);
});

test('react — LyricsSyncView honours activeIndex, clamps it and skips empty lyrics', async () => {
  const { LyricsSyncView } = await load('LyricsSyncView.tsx');
  const clamped = html(h(LyricsSyncView, { title: 'T', artist: 'A', lines: LINES, activeIndex: 9 }));
  assert.match(clamped, /data-lyrics-line="2"[^>]*data-lyrics-active="true"/);
  assert.match(clamped, /data-lyrics-elapsed="true">0:30</);

  assert.equal(html(h(LyricsSyncView, { title: 'T', artist: 'A', lines: [] })), '');

  const cover = html(h(LyricsSyncView, { title: 'T', artist: 'A', lines: LINES, cover: 'https://cdn.test/art.jpg' }));
  assert.match(cover, /src="https:\/\/cdn\.test\/art\.jpg"/);
  assert.match(cover, /alt="T cover"/);
});

test('react — NowPlayingBar formats transport state and clamps the seek ratio', async () => {
  const { NowPlayingBar } = await load('NowPlayingBar.tsx');
  const markup = html(
    h(NowPlayingBar, {
      title: 'Neon after rain',
      artist: 'Mira Sol',
      playing: true,
      position: 60,
      duration: 240,
      liked: true,
      queueCount: 120,
    })
  );

  assert.match(markup, /data-now-playing/);
  assert.match(markup, /data-now-playing-title[^>]*>Neon after rain</);
  assert.match(markup, /data-now-playing-artist[^>]*>Mira Sol</);
  assert.match(markup, /data-now-playing-elapsed[^>]*>1:00</);
  assert.match(markup, /data-now-playing-duration[^>]*>4:00</);
  assert.match(markup, /data-now-playing-progress[^>]*width:25%/);
  assert.equal((markup.match(/data-now-playing-action=/g) || []).length, 3);
  assert.match(markup, /data-now-playing-action="pause"/);
  assert.match(markup, /data-now-playing-like="true"[^>]*aria-label="Remove from favourites"[^>]*aria-pressed="true"/);
  assert.match(markup, /99\+/);
  assert.doesNotMatch(markup, /NaN/);
});

test('react — NowPlayingBar falls back safely with a zero duration and no queue', async () => {
  const { NowPlayingBar } = await load('NowPlayingBar.tsx');
  const bare = html(h(NowPlayingBar, { title: 'Untitled', artist: 'Unknown', position: 40 }));
  assert.match(bare, /data-now-playing-action="play"/);
  assert.match(bare, /data-now-playing-elapsed[^>]*>0:40</);
  assert.doesNotMatch(bare, /data-now-playing-queue[\s\S]*?rounded-full bg-indigo-600/);
  assert.doesNotMatch(bare, /width:Infinity|width:NaN/);
});

test('react — RadarTimelineScrubber labels the active frame and scales to the range', async () => {
  const { RadarTimelineScrubber } = await load('RadarTimelineScrubber.tsx');
  const frames = ['11:00', '11:15', '11:30', '11:45', '12:00'];
  const markup = html(
    h(RadarTimelineScrubber, {
      frames,
      index: 2,
      range: '12h',
      legend: [
        { label: 'Storm', color: '#7c3aed' },
        { label: 'Drizzle', color: '#38bdf8' },
      ],
    })
  );

  assert.match(markup, /data-radar-timeline/);
  assert.match(markup, /data-radar-frame-label[^>]*>11:30</);
  assert.match(markup, /3\/5/);
  assert.equal((markup.match(/data-radar-tick=/g) || []).length, 5);
  assert.equal((markup.match(/data-radar-range=/g) || []).length, 2);
  assert.match(markup, /data-radar-range="12h" aria-pressed="true"/);
  assert.match(markup, /aria-valuenow="2"/);
  assert.match(markup, /Storm/);
  assert.match(markup, /#38bdf8/);
});

test('react — RadarTimelineScrubber clamps out-of-range indexes and guards empty frames', async () => {
  const { RadarTimelineScrubber } = await load('RadarTimelineScrubber.tsx');
  const clamped = html(h(RadarTimelineScrubber, { frames: ['a', 'b', 'c'], index: 42 }));
  assert.match(clamped, /data-radar-frame-label[^>]*>c</);
  assert.match(clamped, /3\/3/);

  assert.equal(html(h(RadarTimelineScrubber, { frames: [] })), '');
});

test('react — HabitStreakGrid clamps levels and exposes streak and best', async () => {
  const { HabitStreakGrid } = await load('HabitStreakGrid.tsx');
  const cells = [
    { date: '2026-11-24', level: 0 },
    { date: '2026-11-25', level: 2 },
    { date: '2026-11-26', level: 9 },
    { date: '2026-11-27', level: -3, note: 'skipped' },
    { date: '2026-11-28', level: 4 },
  ];
  const markup = html(
    h(HabitStreakGrid, { cells, label: 'Morning run', streak: 12, best: 21 })
  );

  assert.match(markup, /data-habit-grid/);
  assert.match(markup, /data-habit-label[^>]*>Morning run</);
  assert.match(markup, /5 days tracked/);
  assert.equal((markup.match(/data-habit-cell=/g) || []).length, 5);
  assert.match(markup, /data-habit-cell="2026-11-26" data-habit-level="4"/);
  assert.match(markup, /data-habit-cell="2026-11-27" data-habit-level="0"/);
  assert.match(markup, /data-habit-streak="12"/);
  assert.match(markup, /12-day streak/);
  assert.match(markup, /data-habit-best[^>]*>Best 21 days</);
  assert.match(markup, /data-habit-legend/);
  assert.match(markup, /2026-11-27 · skipped/);
});

test('react — HabitStreakGrid hides decoration on request and skips empty grids', async () => {
  const { HabitStreakGrid } = await load('HabitStreakGrid.tsx');
  const bare = html(
    h(HabitStreakGrid, { cells: [{ date: '2026-11-30', level: 3 }], legend: false })
  );
  assert.doesNotMatch(bare, /data-habit-legend/);
  assert.doesNotMatch(bare, /data-habit-streak/);
  assert.doesNotMatch(bare, /data-habit-best/);

  assert.equal(html(h(HabitStreakGrid, { cells: [] })), '');
});

test('react — StoriesRail distinguishes unseen, seen, live and the add tile', async () => {
  const { StoriesRail } = await load('StoriesRail.tsx');
  const items = [
    { id: 's1', name: 'Maya Chen' },
    { id: 's2', name: 'Iris', seen: true, avatar: 'https://cdn.test/i.jpg' },
    { id: 's3', name: 'Noah Vale', live: true },
  ];
  const markup = html(h(StoriesRail, { items, heading: 'Following' }));

  assert.match(markup, /data-stories-rail/);
  assert.match(markup, /data-stories-heading[^>]*>Following</);
  assert.match(markup, /data-story-add/);
  assert.match(markup, /Your story/);
  assert.equal((markup.match(/data-story-item=/g) || []).length, 3);
  assert.equal((markup.match(/data-story-seen="true"/g) || []).length, 1);
  assert.equal((markup.match(/data-story-seen="false"/g) || []).length, 2);
  assert.match(markup, /from-fuchsia-500 via-rose-500 to-amber-400/);
  assert.match(markup, /data-story-item="s2" data-story-seen="true"/);
  assert.match(markup, /data-story-item="s1" data-story-seen="false"/);
  assert.match(markup, />Live</);
  assert.match(markup, /MC/);
});

test('react — StoriesRail can hide the add tile and render nothing when empty', async () => {
  const { StoriesRail } = await load('StoriesRail.tsx');
  const stays = html(h(StoriesRail, { items: [], showAdd: true, addLabel: 'Post' }));
  assert.match(stays, /data-story-add/);
  assert.match(stays, /Post/);
  assert.equal((stays.match(/data-story-item=/g) || []).length, 0);

  assert.equal(html(h(StoriesRail, { items: [], showAdd: false })), '');

  const noAdd = html(h(StoriesRail, { items: [{ id: 's1', name: 'Solo' }], showAdd: false, heading: '' }));
  assert.doesNotMatch(noAdd, /data-story-add/);
  assert.doesNotMatch(noAdd, /data-stories-heading/);
});
