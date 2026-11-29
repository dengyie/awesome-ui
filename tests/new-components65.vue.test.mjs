/**
 * v3.11.0 — Vue SSR regression tests
 * InsightReviewQueue, VersionHistoryPanel.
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

const compileSfcParts = (file, id) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id });
  const template = compileTemplate({
    id,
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
  return { cjs, templateCode };
};

const renderSfc = async (file, props) => {
  const { cjs, templateCode } = compileSfcParts(file, 'n65');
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

test('vue SSR — InsightReviewQueue rows, sources rail and credit usage', async () => {
  const html = await renderSfc('InsightReviewQueue.vue', {
    title: 'Autopilot review',
    sources: [
      { id: 'widget', name: 'Feedback widget' },
      { id: 'emails', name: 'Support inbox', paused: true },
    ],
    suggestions: [
      { id: 's1', sourceId: 'widget', sourceName: 'Feedback widget', rawExcerpt: 'Wish export had CSV.', insight: 'Add CSV export to share menu', confidence: 92 },
    ],
    creditUsage: { used: 82, total: 100 },
  });
  assert.ok(html.includes('data-insight-review-queue'));
  assert.ok(html.includes('Autopilot review'));
  assert.ok(html.includes('Credit usage 82/100'));
  assert.ok(html.includes('data-insight-review-source="widget"'));
  assert.ok(html.includes('Support inbox'));
  assert.ok(html.includes('Paused'));
  assert.ok(html.includes('data-insight-review-row="s1"'));
  assert.ok(html.includes('Wish export had CSV.'));
  assert.ok(html.includes('Add CSV export to share menu'));
  assert.ok(html.includes('92%'));
  assert.ok(html.includes('data-insight-review-action="accept"'));
  assert.ok(html.includes('Looks good'));
  assert.ok(html.includes('Add source'));
  assert.ok(!html.includes('data-insight-review-empty'));
});

test('vue SSR — InsightReviewQueue empty queue shows caught-up line', async () => {
  const html = await renderSfc('InsightReviewQueue.vue', {});
  assert.ok(html.includes('data-insight-review-empty'));
  assert.ok(html.includes('All caught up'));
});

test('vue SSR — VersionHistoryPanel rows, current badge and preview', async () => {
  const html = await renderSfc('VersionHistoryPanel.vue', {
    title: 'Version history',
    versions: [
      { id: 'v2', author: 'Alex Smith', initials: 'AS', time: '2 minutes ago', summary: 'Tightened the hero copy.', current: true },
      { id: 'v1', author: 'Pattie Gon', time: '1 hour ago', summary: 'Reworked the checklist layout.' },
    ],
  });
  assert.ok(html.includes('data-version-history'));
  assert.ok(html.includes('Version history'));
  assert.ok(html.includes('data-version-row="v1"'));
  assert.ok(html.includes('Alex Smith'));
  assert.ok(html.includes('2 minutes ago'));
  assert.ok(html.includes('Current'));
  assert.ok(html.includes('data-version-history-preview'));
  assert.ok(html.includes('Tightened the hero copy.'));
  assert.ok(html.includes('data-version-history-restore="v2"'));
  assert.ok(html.includes('disabled'));
  assert.ok(html.includes('Restore version'));
});

test('vue SSR — VersionHistoryPanel empty versions shows empty text', async () => {
  const html = await renderSfc('VersionHistoryPanel.vue', {});
  assert.ok(html.includes('data-version-history-empty'));
  assert.ok(html.includes('No versions yet'));
});
