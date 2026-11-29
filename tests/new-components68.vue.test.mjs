/**
 * v3.14.0 — Vue SSR regression tests
 * InboxList time-bucket group headers enhancement.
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
  const script = compileScript(descriptor, { id: 'n68' });
  const template = compileTemplate({
    id: 'n68',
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

const MESSAGES = [
  { id: 1, sender: 'GoDaddy', subject: 'Refund request', dateLabel: 'AUG 26', unread: true, bucket: 'Yesterday' },
  { id: 2, sender: 'Roger', subject: 'Research less', dateLabel: 'AUG 21', bucket: 'Yesterday' },
  { id: 3, sender: 'Maggie', subject: 'Welcome', dateLabel: 'AUG 19', bucket: 'Last 7 days' },
  { id: 4, sender: 'Stripe', subject: 'Invoice', dateLabel: 'AUG 14', bucket: 'Last 30 days' },
];

test('vue SSR — InboxList bucket headers render at group boundaries', async () => {
  const html = await renderSfc('InboxList.vue', { messages: MESSAGES });
  assert.equal(html.split('data-inbox-bucket=').length - 1, 3, '3 distinct buckets -> 3 headers');
  assert.ok(html.includes('data-inbox-bucket="Yesterday"'));
  assert.ok(html.includes('data-inbox-bucket="Last 7 days"'));
  assert.ok(html.includes('data-inbox-bucket="Last 30 days"'));
  assert.ok(html.includes('uppercase tracking-wide'));
});

test('vue SSR — InboxList without buckets stays flat (backward compat)', async () => {
  const html = await renderSfc('InboxList.vue', {
    messages: MESSAGES.map(({ bucket, ...rest }) => rest),
  });
  assert.ok(!html.includes('data-inbox-bucket'));
  assert.ok(html.includes('GoDaddy'));
});
