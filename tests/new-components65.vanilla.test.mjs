/**
 * v3.11.0 batch — vanilla behavior tests (jsdom)
 * InsightReviewQueue, VersionHistoryPanel.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

const insightSource = stripComponent('InsightReviewQueue.js', 'InsightReviewQueueElement');
const versionSource = stripComponent('VersionHistoryPanel.js', 'VersionHistoryPanelElement');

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
    `const escapeAttribute = (value) =>
      String(value).replace(/[&<>'"]/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;',
      }[char]));
    ${source}\nreturn ${className};`,
  );
  const Klass = factory(window.customElements, window.HTMLElement, window.CustomEvent, window.document);
  if (!window.customElements.get(tag)) {
    window.customElements.define(tag, Klass);
  }
  const el = new Klass();
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  window.document.body.appendChild(el);
  const events = [];
  el.dispatchEvent = ((orig) => (evt) => { events.push(evt); return orig.call(el, evt); })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const click = (el, node) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

// ---------- InsightReviewQueue ----------

const SOURCES = [
  { id: 'widget', name: 'Feedback widget' },
  { id: 'emails', name: 'Support inbox', paused: true },
];
const SUGGESTIONS = [
  { id: 's1', sourceId: 'widget', sourceName: 'Feedback widget', rawExcerpt: 'Wish export had CSV.', insight: 'Add CSV export to share menu', confidence: 92 },
  { id: 's2', sourceId: 'emails', rawExcerpt: 'Prospect asked about SSO twice.', insight: 'Surface SSO in the Pro plan FAQ', confidence: 78 },
];

test('vanilla — InsightReviewQueue renders sources, rows and credit usage', () => {
  const { el } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  el.sources = SOURCES;
  el.suggestions = SUGGESTIONS;
  el.creditUsage = { used: 82, total: 100 };
  assert.ok(el.querySelector('[data-insight-review-queue]'));
  assert.equal(el.querySelector('[data-insight-review-title]').textContent, 'Autopilot review');
  assert.equal(el.querySelector('[data-insight-review-credit]').textContent, 'Credit usage 82/100');
  assert.ok(el.querySelector('[data-insight-review-source="widget"]'));
  assert.ok(el.querySelector('[data-insight-review-source="emails"]').innerHTML.includes('Paused'));
  assert.ok(el.querySelector('[data-insight-review-source-add]'));
  assert.ok(el.querySelector('[data-insight-review-row="s1"]'));
  assert.ok(el.querySelector('[data-insight-review-raw]').textContent.includes('Wish export had CSV.'));
  assert.ok(el.querySelector('[data-insight-review-insight]').textContent.includes('Add CSV export to share menu'));
  assert.ok(el.querySelector('[data-insight-review-row="s1"]').textContent.includes('92%'));
  assert.ok(el.querySelector('[data-insight-review-row="s2"]').textContent.includes('Support inbox'));
  assert.equal(el.querySelectorAll('[data-insight-review-act="s1"]').length, 4);
  assert.equal(el.querySelector('[data-insight-review-empty]'), null);
});

test('vanilla — InsightReviewQueue accept routes row to accepted state', () => {
  const { el, events } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  el.suggestions = SUGGESTIONS;
  const acceptBtn = el.querySelector('[data-insight-review-act="s1"][data-insight-review-action="accept"]');
  click(el, acceptBtn);
  const evt = events.find((e) => e.type === 'insight-action');
  assert.ok(evt, 'insight-action fired');
  assert.deepEqual(evt.detail, { id: 's1', action: 'accept' });
  assert.equal(el.querySelector('[data-insight-review-row="s1"]'), null);
  const done = el.querySelector('[data-insight-review-done="s1"]');
  assert.ok(done);
  assert.equal(el.querySelector('[data-insight-review-state="s1"]').textContent, 'Accepted');
  assert.ok(el.querySelector('[data-insight-review-row="s2"]'), 'other row still pending');
});

test('vanilla — InsightReviewQueue delete removes row entirely', () => {
  const { el } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  el.suggestions = [{ id: 'x', sourceId: 'widget', rawExcerpt: 'r', insight: 'i' }];
  click(el, el.querySelector('[data-insight-review-act="x"][data-insight-review-action="delete"]'));
  assert.equal(el.querySelector('[data-insight-review-row="x"]'), null);
  assert.equal(el.querySelector('[data-insight-review-done="x"]'), null);
  assert.ok(el.querySelector('[data-insight-review-empty]'));
  assert.ok(el.textContent.includes('All caught up'));
});

test('vanilla — InsightReviewQueue source toggle emits and flips badge', () => {
  const { el, events } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  el.sources = [{ id: 'w', name: 'Widget' }];
  assert.ok(el.querySelector('[data-insight-review-source="w"]').textContent.includes('Active'));
  click(el, el.querySelector('[data-insight-review-source="w"]'));
  const evt = events.find((e) => e.type === 'insight-source-toggle');
  assert.ok(evt);
  assert.deepEqual(evt.detail, { id: 'w' });
  assert.ok(el.querySelector('[data-insight-review-source="w"]').textContent.includes('Paused'));
  click(el, el.querySelector('[data-insight-review-source="w"]'));
  assert.ok(el.querySelector('[data-insight-review-source="w"]').textContent.includes('Active'));
});

test('vanilla — InsightReviewQueue add-source button emits', () => {
  const { el, events } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  click(el, el.querySelector('[data-insight-review-source-add]'));
  assert.ok(events.find((e) => e.type === 'insight-source-add'));
});

test('vanilla — InsightReviewQueue escapes html in excerpts and source names', () => {
  const { el } = mount(insightSource, 'InsightReviewQueueElement', 'insight-review-queue');
  el.sources = [{ id: 'w', name: '<b>Bad</b>' }];
  el.suggestions = [{ id: 'x', sourceId: 'w', rawExcerpt: '<em>evil</em>', insight: '<i>nope</i>' }];
  assert.equal(el.querySelector('b'), null);
  assert.equal(el.querySelector('em'), null);
  assert.equal(el.querySelector('i'), null);
  assert.ok(el.querySelector('[data-insight-review-raw]').innerHTML.includes('&lt;em&gt;'));
});

// ---------- VersionHistoryPanel ----------

const VERSIONS = [
  { id: 'v3', author: 'Alex Smith', initials: 'AS', time: '2 minutes ago', summary: 'Tightened the hero copy.', current: true },
  { id: 'v2', author: 'Pattie Gon', time: '1 hour ago', summary: 'Reworked the checklist layout.' },
  { id: 'v1', author: 'Noah Kahan', time: '3 days ago', summary: 'Initial draft.' },
];

test('vanilla — VersionHistoryPanel renders rows, current badge and preview', () => {
  const { el } = mount(versionSource, 'VersionHistoryPanelElement', 'version-history-panel');
  el.versions = VERSIONS;
  assert.ok(el.querySelector('[data-version-history]'));
  assert.equal(el.querySelector('[data-version-history-title]').textContent, 'Version history');
  assert.equal(el.querySelector('[data-version-row="v1"]').getAttribute('aria-pressed'), 'false');
  assert.equal(el.querySelector('[data-version-row="v3"]').getAttribute('aria-pressed'), 'true');
  assert.ok(el.querySelector('[data-version-row="v3"]').textContent.includes('Current'));
  assert.ok(el.querySelector('[data-version-history-summary]').textContent.includes('Tightened the hero copy.'));
  const restore = el.querySelector('[data-version-history-restore]');
  assert.equal(restore.getAttribute('data-version-history-restore'), 'v3');
  assert.equal(restore.disabled, true, 'restore disabled on current version');
});

test('vanilla — VersionHistoryPanel select older version enables restore and emits', () => {
  const { el, events } = mount(versionSource, 'VersionHistoryPanelElement', 'version-history-panel');
  el.versions = VERSIONS;
  click(el, el.querySelector('[data-version-row="v2"]'));
  const selectEvt = events.find((e) => e.type === 'version-select');
  assert.ok(selectEvt);
  assert.deepEqual(selectEvt.detail, { id: 'v2' });
  assert.equal(el.querySelector('[data-version-row="v2"]').getAttribute('aria-pressed'), 'true');
  assert.ok(el.querySelector('[data-version-history-summary]').textContent.includes('Reworked the checklist layout.'));
  const restore = el.querySelector('[data-version-history-restore]');
  assert.equal(restore.getAttribute('data-version-history-restore'), 'v2');
  assert.equal(restore.disabled, false);
  click(el, restore);
  const restoreEvt = events.find((e) => e.type === 'version-restore');
  assert.ok(restoreEvt);
  assert.deepEqual(restoreEvt.detail, { id: 'v2' });
});

test('vanilla — VersionHistoryPanel selectedId attribute drives initial selection', () => {
  const { el } = mount(versionSource, 'VersionHistoryPanelElement', 'version-history-panel', {
    'selected-id': 'v1',
  });
  el.versions = VERSIONS;
  assert.equal(el.querySelector('[data-version-row="v1"]').getAttribute('aria-pressed'), 'true');
  assert.ok(el.querySelector('[data-version-history-summary]').textContent.includes('Initial draft.'));
});

test('vanilla — VersionHistoryPanel empty versions shows empty state', () => {
  const { el } = mount(versionSource, 'VersionHistoryPanelElement', 'version-history-panel');
  assert.ok(el.querySelector('[data-version-history-empty]'));
  assert.ok(el.textContent.includes('No versions yet'));
  assert.equal(el.querySelector('[data-version-history-list]'), null);
});

test('vanilla — VersionHistoryPanel escapes html in author and summary', () => {
  const { el } = mount(versionSource, 'VersionHistoryPanelElement', 'version-history-panel');
  el.versions = [{ id: 'v1', author: '<script>x</script>', time: 'now', summary: '<img onerror=1>' }];
  assert.equal(el.querySelector('script'), null);
  assert.equal(el.querySelector('img'), null);
  assert.ok(el.querySelector('[data-version-history-summary]').innerHTML.includes('&lt;img'));
});
