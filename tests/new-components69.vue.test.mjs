/**
 * v3.15.0 — Vue SSR regression tests
 * ActionSheet, WheelPicker, SegmentedControl.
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

// Compile UiIcon.vue once so child-importing components can resolve it via requireShim.
const compileChildSfc = (file) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n69-child' });
  const template = compileTemplate({
    id: 'n69-child',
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
    return { default: exports.default, render };
  `);
  const childExports = {};
  const { default: child, render: childRender } = factory(vueModule, childExports);
  child.render = childRender;
  return child;
};

const UiIconComponent = compileChildSfc('UiIcon.vue');

const renderSfc = async (file, props) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n69' });
  const template = compileTemplate({
    id: 'n69',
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

test('vue SSR — ActionSheet open renders handle, meta, actions and footer', async () => {
  const html = await renderSfc('ActionSheet.vue', {
    open: true,
    meta: '5 October 2026, 9:09 AM',
    title: 'Snap actions',
    description: 'Choose what to do with this snap.',
    actions: [
      { id: 'delete', label: 'Delete snap', icon: 'trash', tone: 'danger' },
      { id: 'favorite', label: 'Favorite', icon: 'star' },
    ],
    footer: [{ id: 'send', label: 'Send', variant: 'primary' }],
  });
  assert.ok(html.includes('data-action-sheet'));
  assert.ok(html.includes('data-sheet-handle'));
  assert.ok(html.includes('5 October 2026, 9:09 AM'));
  assert.ok(html.includes('Choose what to do with this snap.'));
  assert.ok(html.includes('data-action-sheet-action="delete"'));
  assert.ok(html.includes('data-sheet-tone="danger"'));
  assert.ok(html.includes('data-sheet-footer'));
  assert.ok(html.includes('data-action-sheet-footer-action="send"'));
  assert.ok(html.includes('data-action-sheet-cancel'));
});

test('vue SSR — ActionSheet closed renders nothing', async () => {
  const html = await renderSfc('ActionSheet.vue', { open: false });
  assert.equal(html.includes('data-action-sheet'), false);
});

test('vue SSR — WheelPicker selection, band and value summary', async () => {
  const html = await renderSfc('WheelPicker.vue', {
    title: 'Departure',
    columns: [
      {
        key: 'month',
        label: 'Month',
        options: ['Jan', 'Feb', 'Mar', 'Apr'].map((label) => ({ value: label, label })),
      },
      { key: 'day', label: 'Day', options: ['01', '02', '03'].map((label) => ({ value: label, label })) },
    ],
    value: { month: 'Feb', day: '03' },
  });
  assert.ok(html.includes('data-wheel-picker'));
  assert.ok(html.includes('data-wheel-band'));
  assert.ok(html.includes('data-wheel-column="month"'));
  assert.ok(html.includes('data-wheel-option="Feb" data-wheel-selected="true"'));
  assert.ok(html.includes('data-wheel-option="03" data-wheel-selected="true"'));
  assert.equal(html.split('data-wheel-selected="true"').length - 1, 2);
  assert.ok(html.includes('data-wheel-done'));
  assert.ok(html.includes('data-wheel-column-label="day"'));
  assert.ok(html.includes('month:Feb day:03'));
});

test('vue SSR — SegmentedControl pill thumb and underline variant', async () => {
  const pill = await renderSfc('SegmentedControl.vue', {
    options: [
      { value: 'week', label: 'Week' },
      { value: 'month', label: 'Month', badge: 7 },
    ],
    value: 'month',
    ariaLabel: 'Range',
  });
  assert.ok(pill.includes('data-segmented-control="pill"'));
  assert.ok(pill.includes('data-segment-thumb'));
  assert.ok(pill.includes('data-segment="month" data-segment-active="true"'));
  assert.ok(pill.includes('aria-checked="true"'));
  assert.ok(pill.includes('>7</span>'));

  const underline = await renderSfc('SegmentedControl.vue', {
    variant: 'underline',
    options: [{ value: 'all', label: 'All' }],
    disabled: true,
  });
  assert.ok(underline.includes('data-segmented-control="underline"'));
  assert.ok(!underline.includes('data-segment-thumb'));
  assert.ok(underline.includes('border-b-2'));
  assert.ok(underline.includes('disabled'));
});