/**
 * v3.15.0 batch — React SSR smoke tests
 * ActionSheet, WheelPicker, SegmentedControl (native iOS interaction primitives).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cacheDir = join(here, 'node_modules', '.cache-components');
mkdirSync(cacheDir, { recursive: true });

const transpile = (file) => {
  const source = readFileSync(join(root, 'react', file), 'utf8');
  return ts
    .transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.React,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/from ["']\.\/UiIcon["']/g, 'from "./UiIcon.mjs"');
};

writeFileSync(join(cacheDir, 'UiIcon.mjs'), transpile('UiIcon.tsx'));

const load = async (file) => {
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n69.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

const ACTIONS = [
  { id: 'delete', label: 'Delete snap', icon: 'trash', tone: 'danger' },
  { id: 'favorite', label: 'Favorite', icon: 'star' },
  { id: 'copy', label: 'Copy link', icon: 'copy', hint: 'Public URL' },
  { id: 'archive', label: 'Archive', icon: 'lock', disabled: true },
];

test('React SSR — ActionSheet renders meta, actions, footer and cancel', async () => {
  const { default: ActionSheet } = await load('ActionSheet.tsx');
  const html = renderToStaticMarkup(
    h(ActionSheet, {
      open: true,
      meta: '5 October 2026, 9:09 AM',
      title: 'Snap actions',
      actions: ACTIONS,
      footer: [
        { id: 'export', label: 'Export', icon: 'upload', variant: 'secondary' },
        { id: 'send', label: 'Send', icon: 'send', variant: 'primary' },
      ],
    })
  );
  assert.ok(html.includes('data-action-sheet'));
  assert.ok(html.includes('data-sheet-handle'), 'drag handle');
  assert.ok(html.includes('5 October 2026, 9:09 AM'));
  assert.ok(html.includes('data-action-sheet-action="delete"'));
  assert.ok(html.includes('data-sheet-tone="danger"'));
  assert.ok(html.includes('text-rose-500'), 'danger tone colours the destructive row');
  assert.ok(html.includes('Public URL'), 'hint caption');
  assert.ok(html.includes('disabled'), 'disabled action stays inert');
  assert.ok(html.includes('data-sheet-footer'));
  assert.ok(html.includes('data-action-sheet-footer-action="send"'));
  assert.ok(html.includes('data-action-sheet-cancel'));
  assert.ok(html.includes('Cancel'));
});

test('React SSR — ActionSheet closed renders nothing; bare sheet still has cancel', async () => {
  const { default: ActionSheet } = await load('ActionSheet.tsx');
  assert.equal(renderToStaticMarkup(h(ActionSheet, { open: false })), '');

  const bare = renderToStaticMarkup(h(ActionSheet, { open: true, cancelText: 'Dismiss' }));
  assert.ok(bare.includes('data-action-sheet-cancel'));
  assert.ok(bare.includes('Dismiss'));
  assert.ok(!bare.includes('data-sheet-actions'), 'no action list without actions');
  assert.ok(!bare.includes('data-sheet-footer'), 'no footer without footer items');
  assert.ok(!bare.includes('data-sheet-meta'), 'no meta block without meta/title');
});

test('React SSR — WheelPicker marks the selected option per column', async () => {
  const { default: WheelPicker } = await load('WheelPicker.tsx');
  const html = renderToStaticMarkup(
    h(WheelPicker, {
      title: 'Departure',
      columns: [
        {
          key: 'month',
          label: 'Month',
          options: ['Jan', 'Feb', 'Mar', 'Apr', 'May'].map((label) => ({ value: label, label })),
        },
        {
          key: 'day',
          label: 'Day',
          options: ['01', '02', '03', '04', '05', '06', '07'].map((label) => ({ value: label, label })),
        },
      ],
      value: { month: 'Mar', day: '04' },
    })
  );
  assert.ok(html.includes('data-wheel-picker'));
  assert.ok(html.includes('data-wheel-band'), 'centre selection band');
  assert.ok(html.includes('data-wheel-column="month"'));
  assert.ok(html.includes('data-wheel-column="day"'));
  assert.ok(html.includes('data-wheel-option="Mar" data-wheel-selected="true"'));
  assert.ok(html.includes('data-wheel-option="04" data-wheel-selected="true"'));
  assert.equal(html.split('data-wheel-selected="true"').length - 1, 2, 'exactly one selection per column');
  assert.ok(html.includes('data-wheel-done'));
  assert.ok(html.includes('data-wheel-cancel'));
  assert.ok(html.includes('data-wheel-column-label="month"'));
  assert.ok(html.includes('month:Mar day:04'), 'sr-only value summary');
});

test('React SSR — WheelPicker falls back to the first option and windows rows', async () => {
  const { default: WheelPicker } = await load('WheelPicker.tsx');
  const options = Array.from({ length: 10 }, (_, index) => ({
    value: `v${index}`,
    label: `Option ${index}`,
  }));
  const html = renderToStaticMarkup(h(WheelPicker, { columns: [{ key: 'c', options }], value: {} }));
  assert.ok(html.includes('data-wheel-option="v0" data-wheel-selected="true"'), 'defaults to first option');
  // window = 2 either side of the selection -> 3 rows for the first option
  assert.equal(html.split('data-wheel-option=').length - 1, 3, 'centred window trims the drum');
  assert.ok(!html.includes('data-wheel-column-label'), 'no label strip without column labels');
});

test('React SSR — SegmentedControl pill variant docks a sliding thumb', async () => {
  const { default: SegmentedControl } = await load('SegmentedControl.tsx');
  const html = renderToStaticMarkup(
    h(SegmentedControl, {
      options: [
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month', badge: 12 },
        { value: 'year', label: 'Year' },
      ],
      value: 'month',
      ariaLabel: 'Range',
    })
  );
  assert.ok(html.includes('data-segmented-control="pill"'));
  assert.ok(html.includes('role="radiogroup"'));
  assert.ok(html.includes('data-segment-thumb'));
  assert.ok(/left:calc\(33\.33[0-9]*% \+ 2px\)/.test(html), 'thumb tracks the active index');
  assert.ok(html.includes('data-segment="month" data-segment-active="true"'));
  assert.ok(html.includes('aria-checked="true"'));
  assert.equal(html.split('data-segment-active="true"').length - 1, 1, 'single active segment');
  assert.ok(html.includes('>12</span>'), 'badge chip');
});

test('React SSR — SegmentedControl underline variant drops the thumb, supports disabled', async () => {
  const { default: SegmentedControl } = await load('SegmentedControl.tsx');
  const html = renderToStaticMarkup(
    h(SegmentedControl, {
      variant: 'underline',
      options: [
        { value: 'all', label: 'All' },
        { value: 'mine', label: 'Mine', icon: 'user' },
      ],
      disabled: true,
    })
  );
  assert.ok(html.includes('data-segmented-control="underline"'));
  assert.ok(!html.includes('data-segment-thumb'), 'underline has no thumb');
  assert.ok(html.includes('border-b-2'), 'underline indicator');
  assert.ok(html.includes('data-segment="all" data-segment-active="true"'), 'first option is the default');
  assert.equal(html.split(' disabled').length - 1, 2, 'both segments disabled');
});
