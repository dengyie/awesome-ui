/**
 * v3.15.0 batch — vanilla behavior tests (jsdom)
 * ActionSheet / WheelPicker / SegmentedControl.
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

const keys = (el, key) =>
  el.ownerDocument.dispatchEvent(
    new el.ownerDocument.defaultView.KeyboardEvent('keydown', { key, bubbles: true })
  );

const ACTIONS = JSON.stringify([
  { id: 'delete', label: 'Delete snap', icon: 'trash', tone: 'danger' },
  { id: 'favorite', label: 'Favorite', icon: 'star' },
  { id: 'archive', label: 'Archive', disabled: true },
]);

test('vanilla — ActionSheet renders rows, fires action and cancel', () => {
  const { el, events } = mount(stripComponent('ActionSheet.js', 'ActionSheetElement'), 'ActionSheetElement', 'action-sheet', {
    open: '',
    title: 'Snap actions',
    meta: '5 October 2026',
    actions: ACTIONS,
  });
  assert.ok(el.querySelector('[data-sheet-handle]'));
  assert.equal(el.querySelectorAll('[data-action-sheet-action]').length, 3);
  assert.ok(el.querySelector('[data-action-sheet-action="delete"]').getAttribute('class').includes('text-rose-500'));

  click(el, el.querySelector('[data-action-sheet-action="favorite"]'));
  const action = events.find((e) => e.type === 'action');
  assert.ok(action, 'action event fired');
  assert.equal(action.detail.id, 'favorite');

  click(el, el.querySelector('[data-action-sheet-cancel]'));
  assert.ok(events.find((e) => e.type === 'cancel'), 'cancel event fired');
});

test('vanilla — ActionSheet disabled action is inert and Escape cancels', () => {
  const { el, events } = mount(stripComponent('ActionSheet.js', 'ActionSheetElement'), 'ActionSheetElement', 'action-sheet', {
    open: '',
    actions: ACTIONS,
  });
  click(el, el.querySelector('[data-action-sheet-action="archive"]'));
  assert.equal(events.filter((e) => e.type === 'action').length, 0, 'disabled row fires nothing');

  keys(el, 'Escape');
  assert.ok(events.find((e) => e.type === 'cancel'), 'Escape cancels');
});

test('vanilla — ActionSheet closed clears markup and escapes labels', () => {
  const { el } = mount(stripComponent('ActionSheet.js', 'ActionSheetElement'), 'ActionSheetElement', 'action-sheet', {
    open: '',
    title: '<b>Evil</b>',
    actions: JSON.stringify([{ id: 'x', label: '<img src=x onerror=alert(1)>' }]),
  });
  assert.equal(el.querySelector('b'), null);
  assert.equal(el.querySelector('img'), null);
  assert.ok(el.innerHTML.includes('&lt;img'));

  el.removeAttribute('open');
  assert.equal(el.innerHTML, '', 'closed sheet renders nothing');
});

test('vanilla — WheelPicker click moves the drum and reports values', () => {
  const columns = JSON.stringify([
    { key: 'month', label: 'Month', options: ['Jan', 'Feb', 'Mar', 'Apr'].map((label) => ({ value: label, label })) },
    { key: 'day', label: 'Day', options: ['01', '02', '03'].map((label) => ({ value: label, label })) },
  ]);
  const { el, events } = mount(stripComponent('WheelPicker.js', 'WheelPickerElement'), 'WheelPickerElement', 'wheel-picker', {
    columns,
    value: JSON.stringify({ month: 'Jan', day: '01' }),
  });
  assert.ok(el.querySelector('[data-wheel-option="Jan"]').getAttribute('data-wheel-selected') === 'true');
  const before = el.querySelectorAll('[data-wheel-option]').length;

  click(el, el.querySelector('[data-wheel-column="month"] [data-wheel-option="Mar"]'));
  const change = events.find((e) => e.type === 'column-change');
  assert.ok(change, 'column-change fired');
  assert.equal(change.detail.key, 'month');
  assert.equal(change.detail.value, 'Mar');
  assert.equal(change.detail.values.month, 'Mar');
  assert.equal(change.detail.values.day, '01', 'other columns keep their value');
  assert.ok(el.querySelector('[data-wheel-option="Mar"]').getAttribute('data-wheel-selected') === 'true');
  assert.ok(before >= 1);

  click(el, el.querySelector('[data-wheel-done]'));
  const done = events.find((e) => e.type === 'done');
  assert.ok(done);
  assert.equal(done.detail.values.month, 'Mar');

  click(el, el.querySelector('[data-wheel-cancel]'));
  assert.ok(events.find((e) => e.type === 'cancel'));
});

test('vanilla — WheelPicker window keeps the selection centred', () => {
  const options = JSON.stringify(
    Array.from({ length: 9 }, (_, index) => ({ value: `v${index}`, label: `Option ${index}` }))
  );
  const { el } = mount(stripComponent('WheelPicker.js', 'WheelPickerElement'), 'WheelPickerElement', 'wheel-picker', {
    columns: JSON.stringify([{ key: 'c', options: JSON.parse(options) }]),
    value: JSON.stringify({ c: 'v4' }),
  });
  assert.equal(el.querySelectorAll('[data-wheel-option]').length, 5, '2 rows each side of the selection');
  const selected = el.querySelectorAll('[data-wheel-selected="true"]');
  assert.equal(selected.length, 1);
  assert.equal(selected[0].getAttribute('data-wheel-option'), 'v4');
});

test('vanilla — SegmentedControl fires change, honours disabled and underline', () => {
  const options = JSON.stringify([
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month', badge: 12 },
  ]);
  const { el, events } = mount(stripComponent('SegmentedControl.js', 'SegmentedControlElement'), 'SegmentedControlElement', 'segmented-control', {
    options,
    value: 'week',
    'aria-label': 'Range',
  });
  assert.ok(el.querySelector('[data-segment-thumb]'), 'pill variant docks a thumb');
  assert.equal(el.querySelector('[data-segment="week"]').getAttribute('aria-checked'), 'true');

  click(el, el.querySelector('[data-segment="month"]'));
  const change = events.find((e) => e.type === 'change');
  assert.ok(change, 'change fired');
  assert.equal(change.detail.value, 'month');
  assert.equal(el.getAttribute('value'), 'month');
  assert.equal(el.querySelector('[data-segment="month"]').getAttribute('data-segment-active'), 'true');

  const underline = mount(stripComponent('SegmentedControl.js', 'SegmentedControlElement'), 'SegmentedControlElement', 'segmented-control', {
    options,
    variant: 'underline',
  });
  assert.equal(underline.el.querySelector('[data-segment-thumb]'), null, 'underline has no thumb');
  assert.ok(underline.el.querySelector('[data-segment="week"]').getAttribute('class').includes('border-b-2'));

  const locked = mount(stripComponent('SegmentedControl.js', 'SegmentedControlElement'), 'SegmentedControlElement', 'segmented-control', {
    options,
    disabled: '',
  });
  click(locked.el, locked.el.querySelector('[data-segment="month"]'));
  assert.equal(locked.events.filter((e) => e.type === 'change').length, 0, 'disabled control is inert');
});

test('vanilla — SegmentedControl escapes option labels and icons render', () => {
  const { el } = mount(stripComponent('SegmentedControl.js', 'SegmentedControlElement'), 'SegmentedControlElement', 'segmented-control', {
    options: JSON.stringify([{ value: 'x', label: '<img src=x>', icon: 'user' }]),
  });
  assert.equal(el.querySelector('img'), null);
  assert.ok(el.innerHTML.includes('&lt;img'));
  assert.ok(el.querySelector('svg'), 'icon rendered');
});
