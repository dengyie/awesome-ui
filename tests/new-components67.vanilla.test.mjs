/**
 * v3.13.0 batch — vanilla behavior tests (jsdom)
 * SkeletonChatScreen.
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

const skeletonSource = stripComponent('SkeletonChatScreen.js', 'SkeletonChatScreenElement');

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
  return { el, window };
}

test('vanilla — SkeletonChatScreen two-pane renders both panes with counts', () => {
  const { el } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'two-pane',
    'list-rows': '5',
    'thread-rows': '4',
  });
  assert.ok(el.querySelector('[data-skeleton-chat]'));
  assert.equal(el.querySelector('[data-skeleton-chat]').getAttribute('data-skeleton-chat-variant'), 'two-pane');
  assert.ok(el.querySelector('[data-skeleton-chat-list]'));
  assert.ok(el.querySelector('[data-skeleton-chat-thread]'));
  assert.equal(el.querySelectorAll('[data-skeleton-chat-row]').length, 5);
  assert.equal(el.querySelectorAll('[data-skeleton-chat-message]').length, 4);
  assert.ok(el.innerHTML.includes('animate-pulse'));
  assert.ok(el.querySelector('[data-skeleton-avatar]'));
  assert.ok(el.querySelector('[data-skeleton-bar]'));
});

test('vanilla — SkeletonChatScreen variants omit the other pane', () => {
  const { el: threadEl } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'thread',
  });
  assert.ok(threadEl.querySelector('[data-skeleton-chat-thread]'));
  assert.equal(threadEl.querySelector('[data-skeleton-chat-list]'), null);
  const { el: listEl } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'list',
    'list-rows': '3',
  });
  assert.ok(listEl.querySelector('[data-skeleton-chat-list]'));
  assert.equal(listEl.querySelector('[data-skeleton-chat-thread]'), null);
  assert.equal(listEl.querySelectorAll('[data-skeleton-chat-row]').length, 3);
});

test('vanilla — SkeletonChatScreen animated=false strips pulse classes', () => {
  const { el } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'two-pane',
    animated: 'false',
  });
  assert.equal(el.innerHTML.includes('animate-pulse'), false);
  assert.ok(el.querySelector('[data-skeleton-avatar]'), 'placeholders still render');
});

test('vanilla — SkeletonChatScreen invalid variant falls back to two-pane', () => {
  const { el } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'bogus',
  });
  assert.equal(el.querySelector('[data-skeleton-chat]').getAttribute('data-skeleton-chat-variant'), 'two-pane');
  assert.ok(el.querySelector('[data-skeleton-chat-list]'));
});

test('vanilla — SkeletonChatScreen rerenders on attribute change (variant toggle)', () => {
  const { el } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {
    variant: 'two-pane',
  });
  assert.ok(el.querySelector('[data-skeleton-chat-list]'));
  el.setAttribute('variant', 'thread');
  assert.equal(el.querySelector('[data-skeleton-chat]').getAttribute('data-skeleton-chat-variant'), 'thread');
  assert.equal(el.querySelector('[data-skeleton-chat-list]'), null);
});

test('vanilla — SkeletonChatScreen markup is inert (aria-hidden, no scripts/links)', () => {
  const { el } = mount(skeletonSource, 'SkeletonChatScreenElement', 'skeleton-chat-screen', {});
  assert.equal(el.querySelector('[data-skeleton-chat]').getAttribute('aria-hidden'), 'true');
  assert.equal(el.querySelector('script'), null);
  assert.equal(el.querySelector('a'), null);
  assert.equal(el.querySelector('button'), null);
});
