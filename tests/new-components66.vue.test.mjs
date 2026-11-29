/**
 * v3.12.0 — Vue SSR regression tests
 * DataTable inline cell editing enhancement.
 * Interactive behavior is covered by the vanilla jsdom suite.
 * DataTable.vue imports UiIcon.vue — compile it once and resolve via require shim (n63 pattern).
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
  const script = compileScript(descriptor, { id: 'n66-child' });
  const template = compileTemplate({
    id: 'n66-child',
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
    return exports.default;
  `);
  const childExports = {};
  return factory(vueModule, childExports);
};

const UiIconComponent = compileChildSfc('UiIcon.vue');

const renderSfc = async (file, props) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n66' });
  const template = compileTemplate({
    id: 'n66',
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

const ROWS = [
  { model: 'Claude Sonnet 4.5', price: '$3.00' },
  { model: 'GPT-4o', price: '$2.50' },
];

test('vue SSR — DataTable editable columns render dotted-underline affordance', async () => {
  const html = await renderSfc('DataTable.vue', {
    columns: [
      { key: 'model', label: 'Model' },
      { key: 'price', label: 'Input / 1M', align: 'right' },
    ],
    rows: ROWS,
    editableColumns: ['price'],
  });
  assert.ok(html.includes('data-cell-editable="price"'));
  assert.ok(html.includes('Click to edit'));
  assert.ok(html.includes('$3.00'));
  assert.ok(!html.includes('data-cell-input'), 'no input before user clicks');
  assert.ok(!html.includes('data-cell-editable="model"'));
});

test('vue SSR — DataTable without editableColumns unchanged (backward compat)', async () => {
  const html = await renderSfc('DataTable.vue', {
    columns: [{ key: 'model', label: 'Model' }],
    rows: ROWS,
  });
  assert.ok(!html.includes('data-cell-editable'));
  assert.ok(html.includes('GPT-4o'));
});
