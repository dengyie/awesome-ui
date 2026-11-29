/**
 * v3.14.0 batch — vanilla behavior tests (jsdom)
 * InboxList time-bucket group headers enhancement.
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

const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

const inboxSource = stripComponent('InboxList.js', 'InboxListElement');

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
  el.dispatchEvent = ((orig) => (evt) => { events.push(evt); return orig.call(el, evt); })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const click = (el, node) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

const MESSAGES = [
  { id: 1, sender: 'GoDaddy', subject: 'Refund request', dateLabel: 'AUG 26', unread: true, bucket: 'Yesterday' },
  { id: 2, sender: 'Roger', subject: 'Research less', dateLabel: 'AUG 21', bucket: 'Yesterday' },
  { id: 3, sender: 'Maggie', subject: 'Welcome', dateLabel: 'AUG 19', bucket: 'Last 7 days' },
  { id: 4, sender: 'Stripe', subject: 'Invoice', dateLabel: 'AUG 14', bucket: 'Last 30 days' },
];

test('vanilla — InboxList bucket headers render at boundaries', () => {
  const { el } = mount(inboxSource, 'InboxListElement', 'inbox-list');
  el.messages = MESSAGES;
  const headers = el.querySelectorAll('[data-inbox-bucket]');
  assert.equal(headers.length, 3, '3 distinct buckets -> 3 headers');
  assert.equal(headers[0].getAttribute('data-inbox-bucket'), 'Yesterday');
  assert.equal(headers[1].getAttribute('data-inbox-bucket'), 'Last 7 days');
  assert.equal(headers[2].getAttribute('data-inbox-bucket'), 'Last 30 days');
  assert.ok(el.querySelectorAll('[data-inbox-index]').length === 4, 'all rows still render');
});

test('vanilla — InboxList consecutive same-bucket rows share one header', () => {
  const { el } = mount(inboxSource, 'InboxListElement', 'inbox-list');
  el.messages = [
    { id: 1, sender: 'A', subject: 'x', dateLabel: 'AUG 1', bucket: 'Today' },
    { id: 2, sender: 'B', subject: 'y', dateLabel: 'AUG 1', bucket: 'Today' },
    { id: 3, sender: 'C', subject: 'z', dateLabel: 'AUG 1', bucket: 'Today' },
  ];
  assert.equal(el.querySelectorAll('[data-inbox-bucket]').length, 1, 'single Today header');
});

test('vanilla — InboxList row select still fires with buckets present', () => {
  const { el, events } = mount(inboxSource, 'InboxListElement', 'inbox-list');
  el.messages = MESSAGES;
  click(el, el.querySelectorAll('[data-inbox-index]')[3]);
  const evt = events.find((e) => e.type === 'select');
  assert.ok(evt, 'select fired');
  assert.equal(evt.detail.message.sender, 'Stripe');
});

test('vanilla — InboxList without buckets stays flat and escapes bucket html', () => {
  const { el } = mount(inboxSource, 'InboxListElement', 'inbox-list');
  el.messages = [
    { id: 1, sender: 'A', subject: 'x', dateLabel: 'AUG 1' },
    { id: 2, sender: 'B', subject: 'y', dateLabel: 'AUG 2' },
  ];
  assert.equal(el.querySelectorAll('[data-inbox-bucket]').length, 0, 'no headers without bucket');
  // injected bucket escapes html
  el.messages = [{ id: 1, sender: 'A', subject: 'x', dateLabel: 'AUG 1', bucket: '<b>Evil</b>' }];
  assert.equal(el.querySelector('b'), null);
  assert.ok(el.querySelector('[data-inbox-bucket]').innerHTML.includes('&lt;b&gt;'));
});
