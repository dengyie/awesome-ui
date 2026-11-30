/**
 * v3.16.0 — Vue SSR regression tests
 * SkuOptionGrid, PermissionPrimerSheet, CameraCaptureSheet.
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

const compileChildSfc = (file) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n70-child' });
  const template = compileTemplate({
    id: 'n70-child',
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
  const script = compileScript(descriptor, { id: 'n70' });
  const template = compileTemplate({
    id: 'n70',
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
      const destructuring = bindings.replace(/\s*(\w+)\s+as\s+(\w+)/g, ' $1: $2 ');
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

const GROUPS = [
  {
    key: 'color',
    label: 'Color',
    layout: 'swatch',
    options: [
      { value: 'black', label: 'Black', color: '#111827' },
      { value: 'navy', label: 'Navy', color: '#1e2a44', disabled: true },
    ],
  },
  {
    key: 'fit',
    label: 'Fit',
    layout: 'card',
    options: [
      { value: 'slim', label: 'Slim', hint: 'Tapered' },
      { value: 'relaxed', label: 'Relaxed', hint: 'Boxy', disabled: true },
    ],
  },
];

test('vue SSR — SkuOptionGrid renders chosen, placeholder, sold-out and gated CTA', async () => {
  const html = await renderSfc('SkuOptionGrid.vue', { groups: GROUPS, value: { color: 'black' }, price: '$48.00' });

  assert.ok(html.includes('data-sku-grid'));
  assert.ok(html.includes('data-sku-group="color"'));
  assert.ok(html.includes('data-sku-chosen'));
  assert.ok(html.includes('Black'));
  assert.ok(html.includes('data-sku-placeholder'), 'fit is unselected');
  assert.ok(html.includes('Please select'));
  assert.ok(html.includes('data-sku-option="navy"'));
  assert.match(html, /data-sku-option="navy"[^>]*disabled/, 'sold-out swatch disabled');
  assert.ok(html.includes('Sold out'), 'card caption for sold-out option');
  assert.ok(html.includes('$48.00'));
  const cta = html.slice(html.indexOf('data-sku-cta'));
  assert.match(cta.slice(0, 40), /disabled/, 'CTA gated while fit is missing');
  assert.ok(html.includes('Select fit to continue'));
});

test('vue SSR — SkuOptionGrid complete state hides the hint and enables the CTA', async () => {
  const html = await renderSfc('SkuOptionGrid.vue', {
    groups: GROUPS,
    value: { color: 'black', fit: 'slim' },
    ctaLabel: 'Add to bag',
    showQuantity: false,
  });
  assert.ok(html.includes('Add to bag'));
  assert.ok(!html.includes('data-sku-hint'));
  assert.ok(!html.includes('data-sku-quantity'), 'showQuantity=false hides the stepper');
  const cta = html.slice(html.indexOf('data-sku-cta'));
  assert.ok(!/^data-sku-cta=""? ?disabled/.test(cta.slice(0, 40)), 'CTA enabled when complete');
});

test('vue SSR — PermissionPrimerSheet renders hero, benefits, checkbox and capsules', async () => {
  const html = await renderSfc('PermissionPrimerSheet.vue', {
    permission: 'Location',
    icon: 'globe',
    benefits: ['Find stores near you'],
    showDontAskAgain: true,
  });

  assert.ok(html.includes('data-primer-sheet'));
  assert.ok(html.includes('data-primer-variant="sheet"'));
  assert.ok(html.includes('data-primer-hero'));
  assert.ok(html.includes('Allow Location?'));
  assert.ok(html.includes('Find stores near you'));
  assert.ok(html.includes('data-primer-checkbox'));
  assert.ok(html.includes('data-primer-allow'));
  assert.ok(html.includes('data-primer-dismiss'));
  assert.ok(html.includes('Not now'));
  assert.ok(html.includes('data-primer-footnote'));
});

test('vue SSR — PermissionPrimerSheet centered variant, no footnote, closed state', async () => {
  const html = await renderSfc('PermissionPrimerSheet.vue', {
    variant: 'centered',
    title: 'Turn on notifications',
    footnote: '',
  });
  assert.ok(html.includes('data-primer-variant="centered"'));
  assert.ok(html.includes('Turn on notifications'));
  assert.ok(!html.includes('data-primer-footnote'));
  const closed = await renderSfc('PermissionPrimerSheet.vue', { open: false });
  assert.ok(!closed.includes('data-primer-sheet'), 'closed primer renders no sheet');
});

test('vue SSR — CameraCaptureSheet renders controls, frame, modes and shutter', async () => {
  const html = await renderSfc('CameraCaptureSheet.vue', {
    title: 'Scan receipt',
    flash: 'on',
    galleryImage: 'thumb.png',
  });

  assert.ok(html.includes('data-camera-sheet'));
  assert.ok(html.includes('data-camera-close'));
  assert.ok(html.includes('data-camera-flash-state="on"'));
  assert.ok(html.includes('data-camera-frame-active="true"'));
  assert.ok(html.includes('border-blue-400'));
  assert.ok(html.includes('data-camera-hint'));
  assert.ok(html.includes('data-camera-mode="scan"'));
  assert.ok(html.includes('data-camera-mode-active="true"'));
  assert.ok(html.includes('data-camera-shutter'));
  assert.ok(html.includes('h-[72px] w-[72px]'));
  assert.ok(html.includes('src="thumb.png"'));
  assert.ok(html.includes('Scan receipt'));
});

test('vue SSR — CameraCaptureSheet auto-off and closed state', async () => {
  const html = await renderSfc('CameraCaptureSheet.vue', { autoDetect: false, flash: 'off' });
  assert.ok(html.includes('data-camera-frame-active="false"'));
  assert.ok(html.includes('opacity-0'));
  assert.ok(html.includes('text-zinc-300 hover:text-white'));
  const closed = await renderSfc('CameraCaptureSheet.vue', { open: false });
  assert.ok(!closed.includes('data-camera-sheet'), 'closed camera renders no overlay');
});
