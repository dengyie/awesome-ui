/**
 * v3.18.0 batch — vanilla behavior tests (jsdom)
 * ReviewPhotoGallery / LyricsSyncView / NowPlayingBar /
 * RadarTimelineScrubber / HabitStreakGrid / StoriesRail.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const uiIconSource = readFileSync(join(root, 'vanilla/UiIcon.js'), 'utf8')
  .replace(/^export default uiIcon;\s*$/m, '')
  .replace(/^export function uiIcon/m, 'function uiIcon');

// UiIcon.js already declares escapeAttribute in the same scope, so drop the component copy.
const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

function mount(source, className, tag, attrs = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'https://localhost/',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const factory = new Function(
    'customElements',
    'HTMLElement',
    'CustomEvent',
    'document',
    `${uiIconSource}\n${source}\nreturn ${className};`
  );
  const Klass = factory(window.customElements, window.HTMLElement, window.CustomEvent, window.document);
  if (!window.customElements.get(tag)) {
    window.customElements.define(tag, Klass);
  }
  const el = new Klass();
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  window.document.body.appendChild(el);
  const events = [];
  el.dispatchEvent = ((orig) => (evt) => {
    events.push(evt);
    return orig.call(el, evt);
  })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const click = (el, node) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

const REVIEWS = JSON.stringify([
  {
    id: 'r1',
    author: 'Maya Chen',
    date: '2 days ago',
    rating: 5,
    body: 'Soft cotton.',
    verified: true,
    helpful: 12,
    photos: [{ url: 'https://cdn.test/a.jpg', alt: 'Front view' }],
  },
  {
    id: 'r2',
    author: 'Iris Park',
    date: '1 week ago',
    rating: 4,
    body: 'Sleeves long.',
    photos: [{ url: 'https://cdn.test/b.jpg' }, { url: 'https://cdn.test/c.jpg' }],
  },
]);

const LINES = JSON.stringify([
  { time: 0, text: 'City lights on the window' },
  { time: 12, text: 'Every signal turning slow' },
  { time: 30, text: 'Neon after rain' },
]);

test('vanilla — ReviewPhotoGallery toggles filters and emits photo and helpful events', () => {
  const { el, events } = mount(
    stripComponent('ReviewPhotoGallery.js', 'ReviewPhotoGalleryElement'),
    'ReviewPhotoGalleryElement',
    'review-photo-gallery',
    { reviews: REVIEWS }
  );

  assert.equal(el.querySelectorAll('[data-review-dist-row]').length, 5);
  assert.equal(el.querySelectorAll('[data-review-card]').length, 2);
  assert.equal(el.querySelectorAll('[data-review-photo]').length, 3);
  assert.match(el.textContent, /2 reviews · 2 shown/);
  assert.match(el.textContent, /4\.5/);

  click(el, el.querySelector('[data-review-dist-row="4"]'));
  assert.equal(events.at(-1).type, 'filter-change');
  assert.equal(events.at(-1).detail.stars, 4);
  assert.match(el.textContent, /2 reviews · 1 shown/);
  assert.ok(el.querySelector('[data-review-clear]'));

  click(el, el.querySelector('[data-review-dist-row="4"]'));
  assert.equal(events.at(-1).detail.stars, null);
  assert.equal(el.querySelectorAll('[data-review-card]').length, 2);

  click(el, el.querySelector('[data-review-photo="0"]'));
  const photo = events.at(-1);
  assert.equal(photo.type, 'photo-click');
  assert.equal(photo.detail.reviewId, 'r1');
  assert.equal(photo.detail.index, 0);
  assert.equal(photo.detail.url, 'https://cdn.test/a.jpg');

  click(el, el.querySelector('[data-review-helpful="r1"]'));
  assert.equal(events.at(-1).type, 'helpful');
  assert.equal(events.at(-1).detail.helpful, 12);
});

test('vanilla — ReviewPhotoGallery applies a filter attribute and renders an empty state', () => {
  const { el, events } = mount(
    stripComponent('ReviewPhotoGallery.js', 'ReviewPhotoGalleryElement'),
    'ReviewPhotoGalleryElement',
    'review-photo-gallery',
    { reviews: REVIEWS, filter: '2' }
  );
  assert.match(el.textContent, /2 reviews · 0 shown/);
  assert.ok(el.querySelector('[data-review-empty]'));

  click(el, el.querySelector('[data-review-clear]'));
  assert.equal(events.at(-1).detail.stars, null);
  assert.equal(el.querySelectorAll('[data-review-card]').length, 2);
});

test('vanilla — LyricsSyncView follows time and seeks from a lyric line', () => {
  const { el, events } = mount(
    stripComponent('LyricsSyncView.js', 'LyricsSyncViewElement'),
    'LyricsSyncViewElement',
    'lyrics-sync-view',
    { title: 'Neon after rain', artist: 'Mira Sol', lines: LINES, time: '20' }
  );

  assert.equal(el.querySelectorAll('[data-lyrics-line]').length, 3);
  assert.equal(el.querySelectorAll('[data-lyrics-active]').length, 1);
  assert.equal(el.querySelector('[data-lyrics-elapsed]').textContent, '0:20');
  assert.equal(el.querySelector('[data-lyrics-line="1"]').getAttribute('data-lyrics-active'), 'true');

  click(el, el.querySelector('[data-lyrics-line="2"]'));
  assert.equal(events.at(-1).type, 'seek');
  assert.equal(events.at(-1).detail.time, 30);
  assert.equal(events.at(-1).detail.index, 2);
});

test('vanilla — LyricsSyncView clamps active-index and clears empty lines', () => {
  const { el } = mount(
    stripComponent('LyricsSyncView.js', 'LyricsSyncViewElement'),
    'LyricsSyncViewElement',
    'lyrics-sync-view',
    { title: 'T', artist: 'A', lines: LINES, 'active-index': '9' }
  );
  assert.equal(el.querySelector('[data-lyrics-line="2"]').getAttribute('data-lyrics-active'), 'true');
  assert.equal(el.querySelector('[data-lyrics-elapsed]').textContent, '0:30');

  el.setAttribute('lines', '[]');
  assert.equal(el.innerHTML, '');
});

test('vanilla — NowPlayingBar wires transport buttons, like, queue and seek', () => {
  const { el, events } = mount(
    stripComponent('NowPlayingBar.js', 'NowPlayingBarElement'),
    'NowPlayingBarElement',
    'now-playing-bar',
    {
      title: 'Neon after rain',
      artist: 'Mira Sol',
      position: '60',
      duration: '240',
      liked: '',
      'queue-count': '120',
    }
  );

  assert.equal(el.querySelector('[data-now-playing-elapsed]').textContent, '1:00');
  assert.equal(el.querySelector('[data-now-playing-duration]').textContent, '4:00');
  assert.equal(el.querySelector('[data-now-playing-progress]').style.width, '25%');
  assert.match(el.textContent, /99\+/);

  click(el, el.querySelector('[data-now-playing-action="play"]'));
  assert.equal(events.at(-1).type, 'toggle-play');
  click(el, el.querySelector('[data-now-playing-action="previous"]'));
  assert.equal(events.at(-1).type, 'prev');
  click(el, el.querySelector('[data-now-playing-action="next"]'));
  assert.equal(events.at(-1).type, 'next');
  click(el, el.querySelector('[data-now-playing-like]'));
  assert.equal(events.at(-1).type, 'like');
  click(el, el.querySelector('[data-now-playing-queue]'));
  assert.equal(events.at(-1).type, 'queue');

  const track = el.querySelector('[data-now-playing-track]');
  track.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });
  track.dispatchEvent(
    new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, clientX: 50 })
  );
  assert.equal(events.at(-1).type, 'seek');
  assert.equal(events.at(-1).detail.ratio, 0.25);
});

test('vanilla — NowPlayingBar emits nothing for a zero-duration seek', () => {
  const { el, events } = mount(
    stripComponent('NowPlayingBar.js', 'NowPlayingBarElement'),
    'NowPlayingBarElement',
    'now-playing-bar',
    { title: 'Untitled', artist: 'Unknown', position: '40' }
  );
  assert.equal(el.querySelector('[data-now-playing-elapsed]').textContent, '0:40');
  const track = el.querySelector('[data-now-playing-track]');
  track.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });
  track.dispatchEvent(
    new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, clientX: 100 })
  );
  assert.equal(events.length, 0);
});

test('vanilla — RadarTimelineScrubber plays, switches range and scrubs frames', () => {
  const { el, events } = mount(
    stripComponent('RadarTimelineScrubber.js', 'RadarTimelineScrubberElement'),
    'RadarTimelineScrubberElement',
    'radar-timeline-scrubber',
    {
      frames: JSON.stringify(['11:00', '11:15', '11:30', '11:45', '12:00']),
      index: '2',
    }
  );

  assert.equal(el.querySelector('[data-radar-frame-label]').textContent, '11:30');
  assert.match(el.textContent, /3\/5/);
  assert.equal(el.querySelectorAll('[data-radar-tick]').length, 5);

  click(el, el.querySelector('[data-radar-play]'));
  assert.equal(events.at(-1).type, 'toggle-play');

  click(el, el.querySelector('[data-radar-range="12h"]'));
  assert.equal(events.at(-1).type, 'range-change');
  assert.equal(events.at(-1).detail.range, '12h');

  const track = el.querySelector('[data-radar-track]');
  track.getBoundingClientRect = () => ({ left: 0, width: 200, top: 0, height: 12, right: 200, bottom: 12 });
  track.dispatchEvent(
    new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true, clientX: 150 })
  );
  assert.equal(events.at(-1).type, 'frame-change');
  assert.equal(events.at(-1).detail.index, 3);

  track.dispatchEvent(
    new el.ownerDocument.defaultView.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })
  );
  assert.equal(events.at(-1).detail.index, 1);
});

test('vanilla — RadarTimelineScrubber guards empty frames and clamps indexes', () => {
  const { el } = mount(
    stripComponent('RadarTimelineScrubber.js', 'RadarTimelineScrubberElement'),
    'RadarTimelineScrubberElement',
    'radar-timeline-scrubber',
    { frames: JSON.stringify([]) }
  );
  assert.equal(el.innerHTML, '');

  el.setAttribute('frames', JSON.stringify(['a', 'b', 'c']));
  el.setAttribute('index', '99');
  assert.equal(el.querySelector('[data-radar-frame-label]').textContent, 'c');
  assert.match(el.textContent, /3\/3/);
});

test('vanilla — HabitStreakGrid clamps levels and emits the clicked cell', () => {
  const { el, events } = mount(
    stripComponent('HabitStreakGrid.js', 'HabitStreakGridElement'),
    'HabitStreakGridElement',
    'habit-streak-grid',
    {
      cells: JSON.stringify([
        { date: '2026-11-24', level: 0 },
        { date: '2026-11-25', level: 2 },
        { date: '2026-11-26', level: 9 },
        { date: '2026-11-27', level: -3, note: 'skipped' },
      ]),
      label: 'Morning run',
      streak: '12',
      best: '21',
    }
  );

  assert.match(el.textContent, /Morning run/);
  assert.match(el.textContent, /4 days tracked/);
  assert.equal(el.querySelectorAll('[data-habit-cell]').length, 4);
  assert.equal(el.querySelector('[data-habit-cell="2026-11-26"]').getAttribute('data-habit-level'), '4');
  assert.equal(el.querySelector('[data-habit-cell="2026-11-27"]').getAttribute('data-habit-level'), '0');
  assert.match(el.textContent, /12-day streak/);
  assert.match(el.textContent, /Best 21 days/);

  click(el, el.querySelector('[data-habit-cell="2026-11-27"]'));
  assert.equal(events.at(-1).type, 'cell-click');
  assert.equal(events.at(-1).detail.date, '2026-11-27');
  assert.equal(events.at(-1).detail.level, 0);
  assert.equal(events.at(-1).detail.note, 'skipped');
});

test('vanilla — HabitStreakGrid hides the legend on request and clears empty grids', () => {
  const { el } = mount(
    stripComponent('HabitStreakGrid.js', 'HabitStreakGridElement'),
    'HabitStreakGridElement',
    'habit-streak-grid',
    { cells: JSON.stringify([{ date: '2026-11-30', level: 3 }]), 'no-legend': '' }
  );
  assert.equal(el.querySelector('[data-habit-legend]'), null);
  assert.equal(el.querySelector('[data-habit-streak]'), null);

  el.setAttribute('cells', '[]');
  assert.equal(el.innerHTML, '');
});

test('vanilla — StoriesRail separates unseen, seen and live and emits selection', () => {
  const { el, events } = mount(
    stripComponent('StoriesRail.js', 'StoriesRailElement'),
    'StoriesRailElement',
    'stories-rail',
    {
      items: JSON.stringify([
        { id: 's1', name: 'Maya Chen' },
        { id: 's2', name: 'Iris', seen: true, avatar: 'https://cdn.test/i.jpg' },
        { id: 's3', name: 'Noah Vale', live: true },
      ]),
      heading: 'Following',
      'show-add': '',
    }
  );

  assert.match(el.textContent, /Following/);
  assert.ok(el.querySelector('[data-story-add]'));
  assert.equal(el.querySelectorAll('[data-story-item]').length, 3);
  assert.equal(el.querySelectorAll('[data-story-seen="true"]').length, 1);
  assert.match(el.textContent, /Live/);
  assert.match(el.textContent, /MC/);

  click(el, el.querySelector('[data-story-item="s3"]'));
  assert.equal(events.at(-1).type, 'select');
  assert.equal(events.at(-1).detail.id, 's3');
  assert.equal(events.at(-1).detail.index, 2);

  click(el, el.querySelector('[data-story-add]'));
  assert.equal(events.at(-1).type, 'add');
});

test('vanilla — StoriesRail clears when it has neither items nor the add tile', () => {
  const { el } = mount(
    stripComponent('StoriesRail.js', 'StoriesRailElement'),
    'StoriesRailElement',
    'stories-rail',
    { items: JSON.stringify([]) }
  );
  assert.equal(el.innerHTML, '');

  el.setAttribute('show-add', '');
  assert.ok(el.querySelector('[data-story-add]'));
  el.removeAttribute('show-add');
  assert.equal(el.innerHTML, '');
});
