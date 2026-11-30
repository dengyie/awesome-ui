/**
 * v3.17.0 — Vue SSR regression tests
 * SeatMap, TicketStub, ActivityRings.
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
  const script = compileScript(descriptor, { id: 'n71-child' });
  const template = compileTemplate({
    id: 'n71-child',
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
  const script = compileScript(descriptor, { id: 'n71' });
  const template = compileTemplate({
    id: 'n71',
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

const TIERS = [
  { id: 'extra', label: 'Extra legroom', price: '+$18', tone: 'amber' },
  { id: 'front', label: 'Front cabin', price: '+$32', tone: 'emerald' },
];

const SEATS = [
  { id: '1B', tier: 'front' },
  { id: '2D', status: 'occupied' },
  { id: '3A', tier: 'extra', note: 'window' },
];

test('vue — SeatMap renders the cabin grid, tiers and occupied seats', async () => {
  const markup = await renderSfc('SeatMap.vue', {
    layout: 'ABC|DEF',
    rows: 3,
    seats: SEATS,
    tiers: TIERS,
    title: 'Choose your seat',
  });

  assert.match(markup, /data-seat-map/);
  assert.match(markup, /Choose your seat/);
  assert.equal((markup.match(/data-seat-id=/g) || []).length, 18);
  assert.equal((markup.match(/data-seat-status="occupied"/g) || []).length, 1);
  assert.match(markup, /data-seat-tier="front"/);
  assert.match(markup, /Seat 2D, unavailable/);
  assert.match(markup, /data-seat-legend/);
  assert.match(markup, /Extra legroom/);
  assert.match(markup, /Tap a seat to select it/);
});

test('vue — SeatMap shows the controlled selection and hides the summary on request', async () => {
  const markup = await renderSfc('SeatMap.vue', {
    rows: 2,
    layout: 'AB|CD',
    selected: '2C',
    seats: SEATS,
    tiers: TIERS,
  });
  assert.equal((markup.match(/data-seat-status="selected"/g) || []).length, 1);
  assert.match(markup, /aria-pressed="true"/);
  assert.match(markup, /Seat <span class="font-semibold[^>]*>2C<\/span>/);

  const bare = await renderSfc('SeatMap.vue', { rows: 1, layout: 'AB', summary: false });
  assert.doesNotMatch(bare, /data-seat-summary/);
});

test('vue — SeatMap aisle labels and empty layout stay stable', async () => {
  const aisle = await renderSfc('SeatMap.vue', { rows: 4, layout: 'ABC|DEF', rowLabels: 'aisle' });
  assert.equal((aisle.match(/data-seat-row=/g) || []).length, 4);

  const zero = await renderSfc('SeatMap.vue', { rows: 0, layout: '' });
  assert.equal((zero.match(/data-seat-id=/g) || []).length, 0);
});

test('vue — TicketStub paints a deterministic code and exposes metadata', async () => {
  const props = {
    title: 'Paris → Nice',
    brand: 'Air France',
    subtitle: 'Economy · AF7704',
    code: 'AF7704-2026-14A',
    codeLabel: 'AF7704 14A 2F9K',
    meta: [
      { label: 'Gate', value: 'B12' },
      { label: 'Boards', value: '08:40' },
      { label: 'Seat', value: '14A', mono: true },
    ],
    actions: [{ label: 'Add to Wallet' }, { label: 'Details', variant: 'ghost' }],
  };
  const first = await renderSfc('TicketStub.vue', props);
  const second = await renderSfc('TicketStub.vue', props);

  assert.equal(first, second);
  assert.match(first, /data-ticket-title/);
  assert.match(first, /data-ticket-meta/);
  assert.equal((first.match(/<dt/g) || []).length, 3);
  assert.match(first, /AF7704 14A 2F9K/);
  assert.match(first, /data-ticket-action="Add to Wallet"/);
  assert.match(first, /border-dashed/);
  assert.equal((first.match(/<rect/g) || []).length > 40, true);

  const other = await renderSfc('TicketStub.vue', { ...props, code: 'ZZ0001' });
  assert.notEqual(first, other);
});

test('vue — TicketStub can drop the perforation and add a barcode', async () => {
  const markup = await renderSfc('TicketStub.vue', { title: 'Concert', perforated: false, barcode: true });
  assert.doesNotMatch(markup, /border-dashed/);
  assert.match(markup, /class="mt-3 flex h-8 items-end/);
  assert.doesNotMatch(markup, /data-ticket-meta/);
});

test('vue — ActivityRings clamps ratios, caps at four rings and badges completion', async () => {
  const markup = await renderSfc('ActivityRings.vue', {
    rings: [
      { id: 'move', label: 'Move', value: 900, goal: 600, unit: 'kcal', tone: 'rose' },
      { id: 'exercise', label: 'Exercise', value: 12, goal: 30, unit: 'min', tone: 'emerald' },
      { id: 'stand', label: 'Stand', value: 0, goal: 0, unit: 'h', tone: 'sky' },
      { id: 'mind', label: 'Mindful', value: 5, goal: 10, unit: 'min', tone: 'violet' },
      { id: 'extra', label: 'Extra', value: 1, goal: 2, tone: 'amber' },
    ],
    caption: 'Week 48',
  });

  assert.equal((markup.match(/data-ring-id=/g) || []).length, 4);
  assert.doesNotMatch(markup, /data-ring-id="extra"/);
  assert.match(markup, /data-ring-id="move" data-ring-ratio="1.000"/);
  assert.match(markup, /data-ring-id="exercise" data-ring-ratio="0.400"/);
  assert.doesNotMatch(markup, /NaN/);
  assert.match(markup, /150\s*(?:<!-- -->)?\s*%/);
  assert.match(markup, /Week 48/);
  assert.match(markup, /aria-label="Move 900 of 600, Exercise 12 of 30/);
});

test('vue — ActivityRings can hide the legend', async () => {
  const markup = await renderSfc('ActivityRings.vue', {
    rings: [{ id: 'a', label: 'A', value: 1, goal: 2 }],
    legend: false,
  });
  assert.doesNotMatch(markup, /data-ring-legend/);
  assert.match(markup, /data-activity-rings/);
});
