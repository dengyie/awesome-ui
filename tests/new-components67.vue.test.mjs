/**
 * v3.13.0 — Vue SSR regression tests
 * SkeletonChatScreen.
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

const renderSfc = async (file, props) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n67' });
  const template = compileTemplate({
    id: 'n67',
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
  const factory = new Function('vueMod', `
    const require = (name) => (name === 'vue' ? vueMod : null);
    const exports = {};
    ${cjs}
    ${templateCode}
    return { default: exports.default, render };
  `);
  const { default: component, render } = factory(vueModule);
  component.render = render;
  const app = vueModule.createSSRApp(component, props);
  return renderToString(app);
};

test('vue SSR — SkeletonChatScreen two-pane renders list rows and thread bubbles', async () => {
  const html = await renderSfc('SkeletonChatScreen.vue', { variant: 'two-pane', listRows: 5, threadRows: 4 });
  assert.ok(html.includes('data-skeleton-chat '));
  assert.ok(html.includes('data-skeleton-chat-variant="two-pane"'));
  assert.ok(html.includes('aria-hidden="true"'));
  assert.ok(html.includes('data-skeleton-chat-list'));
  assert.ok(html.includes('data-skeleton-chat-thread'));
  assert.equal(html.split('data-skeleton-chat-row=').length - 1, 5, '5 list rows');
  assert.equal(html.split('data-skeleton-chat-message=').length - 1, 4, '4 thread messages');
  assert.ok(html.includes('animate-pulse'), 'pulse animation on by default');
});

test('vue SSR — SkeletonChatScreen variants and animated toggle', async () => {
  const thread = await renderSfc('SkeletonChatScreen.vue', { variant: 'thread', threadRows: 2 });
  assert.ok(thread.includes('data-skeleton-chat-variant="thread"'));
  assert.ok(thread.includes('data-skeleton-chat-thread'));
  assert.ok(!thread.includes('data-skeleton-chat-list'), 'thread variant omits list');
  const list = await renderSfc('SkeletonChatScreen.vue', { variant: 'list', listRows: 3 });
  assert.ok(list.includes('data-skeleton-chat-list'));
  assert.ok(!list.includes('data-skeleton-chat-thread'), 'list variant omits thread');
  const still = await renderSfc('SkeletonChatScreen.vue', { variant: 'thread', animated: false, threadRows: 2 });
  assert.ok(!still.includes('animate-pulse'), 'animated=false disables pulse');
});
