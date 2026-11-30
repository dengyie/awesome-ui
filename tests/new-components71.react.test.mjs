/**
 * v3.17.0 batch — React SSR smoke tests
 * SeatMap, TicketStub, ActivityRings.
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n71.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;
const html = (el) => renderToStaticMarkup(el);

const TIERS = [
  { id: 'extra', label: 'Extra legroom', price: '+$18', tone: 'amber' },
  { id: 'front', label: 'Front cabin', price: '+$32', tone: 'emerald' },
];

const SEATS = [
  { id: '1B', tier: 'front' },
  { id: '2D', status: 'occupied' },
  { id: '3A', tier: 'extra', note: 'window' },
];

test('react — SeatMap lays out the cabin, legends tiers and flags occupied seats', async () => {
  const { SeatMap } = await load('SeatMap.tsx');
  const markup = html(
    h(SeatMap, { layout: 'ABC|DEF', rows: 3, seats: SEATS, tiers: TIERS, title: 'Choose your seat' })
  );

  assert.match(markup, /data-seat-map/);
  assert.match(markup, /Choose your seat/);
  // 3 rows x 6 seats
  assert.equal((markup.match(/data-seat-id=/g) || []).length, 18);
  assert.equal((markup.match(/data-seat-status="available"/g) || []).length, 17);
  assert.equal((markup.match(/data-seat-status="occupied"/g) || []).length, 1);
  assert.match(markup, /data-seat-tier="front"/);
  assert.match(markup, /Seat 2D, unavailable/);
  assert.match(markup, /data-seat-legend/);
  assert.match(markup, /Extra legroom/);
  assert.match(markup, /\+\$32/);
  assert.match(markup, /Tap a seat to select it/);
});

test('react — SeatMap keeps the selected seat idempotent and supports aisle row labels', async () => {
  const { SeatMap } = await load('SeatMap.tsx');
  const controlled = html(h(SeatMap, { rows: 2, layout: 'AB|CD', selected: '2C', seats: SEATS, tiers: TIERS }));
  assert.match(controlled, /data-seat-status="selected"/);
  assert.equal((controlled.match(/data-seat-status="selected"/g) || []).length, 1);
  assert.match(controlled, /aria-pressed="true"/);
  assert.match(controlled, /Seat <span class="font-semibold[^>]*>2C<\/span>/);

  const aisle = html(h(SeatMap, { rows: 4, layout: 'ABC|DEF', rowLabels: 'aisle' }));
  assert.equal((aisle.match(/data-seat-row=/g) || []).length, 4);
});

test('react — SeatMap honours disabled and empty layout guards', async () => {
  const { SeatMap } = await load('SeatMap.tsx');
  const markup = html(h(SeatMap, { rows: 1, layout: 'A|B', disabled: true }));
  assert.match(markup, /disabled/);
  const zero = html(h(SeatMap, { rows: 0 }));
  assert.equal((zero.match(/data-seat-id=/g) || []).length, 0);
});

test('react — TicketStub renders the pass with a deterministic placeholder code', async () => {
  const { TicketStub } = await load('TicketStub.tsx');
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
  const first = html(h(TicketStub, props));
  const second = html(h(TicketStub, props));

  assert.equal(first, second, 'code art must be deterministic for the same input');
  assert.match(first, /data-ticket-title/);
  assert.match(first, /Paris → Nice/);
  assert.match(first, /data-ticket-meta/);
  assert.equal((first.match(/<dt/g) || []).length, 3);
  assert.match(first, /AF7704 14A 2F9K/);
  assert.match(first, /data-ticket-action="Add to Wallet"/);
  assert.match(first, /border-dashed/);

  const other = html(h(TicketStub, { ...props, code: 'ZZ0001' }));
  assert.notEqual(first, other, 'different codes must paint different patterns');
});

test('react — TicketStub drops the perforation and adds a barcode on request', async () => {
  const { TicketStub } = await load('TicketStub.tsx');
  const plain = html(h(TicketStub, { title: 'Concert', perforated: false, barcode: true }));
  assert.doesNotMatch(plain, /border-dashed/);
  assert.match(plain, /aria-hidden="true" class="mt-3 flex h-8 items-end/);
  assert.doesNotMatch(plain, /data-ticket-meta/);
});

test('react — ActivityRings clamps ratios and only draws four rings', async () => {
  const { ActivityRings } = await load('ActivityRings.tsx');
  const rings = [
    { id: 'move', label: 'Move', value: 900, goal: 600, unit: 'kcal', tone: 'rose' },
    { id: 'exercise', label: 'Exercise', value: 12, goal: 30, unit: 'min', tone: 'emerald' },
    { id: 'stand', label: 'Stand', value: 0, goal: 0, unit: 'h', tone: 'sky' },
    { id: 'mind', label: 'Mindful', value: 5, goal: 10, unit: 'min', tone: 'violet' },
    { id: 'extra', label: 'Extra', value: 1, goal: 2, tone: 'amber' },
  ];
  const markup = html(h(ActivityRings, { rings, caption: 'Week 48' }));

  assert.equal((markup.match(/data-ring-id=/g) || []).length, 4);
  assert.doesNotMatch(markup, /data-ring-id="extra"/);
  assert.match(markup, /data-ring-id="move" data-ring-ratio="1.000"/);
  assert.match(markup, /data-ring-id="exercise" data-ring-ratio="0.400"/);
  assert.match(markup, /data-ring-id="stand" data-ring-ratio="0.000"/);
  assert.doesNotMatch(markup, /NaN/);
  assert.match(markup, />150%</);
  assert.match(markup, /Week 48/);
  assert.match(markup, /aria-label="Move 900 of 600, Exercise 12 of 30/);
});

test('react — ActivityRings renders nothing without rings and can hide the legend', async () => {
  const { ActivityRings } = await load('ActivityRings.tsx');
  assert.equal(html(h(ActivityRings, { rings: [] })), '');
  const bare = html(
    h(ActivityRings, { rings: [{ id: 'a', label: 'A', value: 1, goal: 2 }], legend: false })
  );
  assert.doesNotMatch(bare, /data-ring-legend/);
  assert.match(bare, /data-activity-rings/);
});
