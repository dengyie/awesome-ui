/**
 * v3.16.0 batch — React SSR smoke tests
 * SkuOptionGrid, PermissionPrimerSheet, CameraCaptureSheet.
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n70.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

const GROUPS = [
  {
    key: 'color',
    label: 'Color',
    layout: 'swatch',
    options: [
      { value: 'black', label: 'Black', color: '#111827' },
      { value: 'sand', label: 'Sand', color: '#d6c7b0' },
      { value: 'navy', label: 'Navy', color: '#1e2a44', disabled: true },
    ],
  },
  {
    key: 'size',
    label: 'Size',
    options: [
      { value: 's', label: 'S' },
      { value: 'm', label: 'M' },
      { value: 'xl', label: 'XL', disabled: true },
    ],
  },
];

test('React SSR — SkuOptionGrid shows chosen value, placeholder, sold-out and gated CTA', async () => {
  const { default: SkuOptionGrid } = await load('SkuOptionGrid.tsx');
  const html = renderToStaticMarkup(h(SkuOptionGrid, { groups: GROUPS, value: { color: 'black' }, price: '$48.00' }));

  assert.ok(html.includes('data-sku-grid'));
  assert.ok(html.includes('data-sku-group="color"'));
  assert.ok(html.includes('data-sku-chosen'), 'chosen colour label');
  assert.ok(html.includes('>Black<'));
  assert.ok(html.includes('data-sku-placeholder'), 'size still unselected');
  assert.ok(html.includes('Please select'));
  assert.ok(html.includes('data-sku-option="navy"'));
  assert.ok(html.includes('data-sku-selected="true"'), 'black is active');
  assert.ok(html.includes('text-white drop-shadow'), 'swatch check tick');
  assert.ok(html.includes('data-sku-layout="card"') === false, 'no card group passed');
  assert.ok(html.includes('Sold-out options are disabled.'));
  assert.match(html, /data-sku-cta="true" disabled/, 'CTA gated while size is missing');
  assert.ok(html.includes('Select size to continue'));
  assert.ok(html.includes('· $48.00'));
});

test('React SSR — SkuOptionGrid ready state enables the CTA', async () => {
  const { default: SkuOptionGrid } = await load('SkuOptionGrid.tsx');
  const html = renderToStaticMarkup(
    h(SkuOptionGrid, { groups: GROUPS, value: { color: 'sand', size: 'm' }, ctaLabel: 'Add to bag', showQuantity: false })
  );
  const cta = html.slice(html.indexOf('data-sku-cta'));
  assert.ok(!/^data-sku-cta disabled/.test(cta.slice(0, 40)), 'CTA enabled when complete');
  assert.ok(html.includes('Add to bag'));
  assert.ok(!html.includes('data-sku-quantity'), 'showQuantity=false hides the stepper');
  assert.ok(!html.includes('data-sku-hint'));
});

test('React SSR — PermissionPrimerSheet renders hero, benefits, checkbox and both capsules', async () => {
  const { default: PermissionPrimerSheet } = await load('PermissionPrimerSheet.tsx');
  const html = renderToStaticMarkup(
    h(PermissionPrimerSheet, {
      permission: 'Location',
      icon: 'globe',
      benefits: ['Find stores near you', 'Get pickup alerts'],
      showDontAskAgain: true,
    })
  );

  assert.ok(html.includes('data-primer-sheet'));
  assert.ok(html.includes('data-primer-variant="sheet"'));
  assert.ok(html.includes('data-primer-hero'));
  assert.ok(html.includes('Allow Location?'));
  assert.ok(html.includes('data-primer-benefits'));
  assert.ok(html.includes('Find stores near you'));
  assert.ok(html.includes('data-primer-checkbox'));
  assert.ok(html.includes('data-primer-allow'));
  assert.ok(html.includes('data-primer-dismiss'));
  assert.ok(html.includes('>Not now<'));
  assert.ok(html.includes('data-primer-footnote'));
  assert.ok(html.includes('mx-auto mb-4 block h-1 w-9'), 'sheet drag handle');
});

test('React SSR — PermissionPrimerSheet centered variant and closed state', async () => {
  const { default: PermissionPrimerSheet } = await load('PermissionPrimerSheet.tsx');
  const html = renderToStaticMarkup(
    h(PermissionPrimerSheet, { variant: 'centered', title: 'Turn on notifications', footnote: '' })
  );
  assert.ok(html.includes('data-primer-variant="centered"'));
  assert.ok(html.includes('items-center justify-center'));
  assert.ok(!html.includes('data-primer-footnote'), 'empty footnote hides the line');
  assert.equal(renderToStaticMarkup(h(PermissionPrimerSheet, { open: false })), '');
});

test('React SSR — CameraCaptureSheet renders control row, frame, modes and shutter', async () => {
  const { default: CameraCaptureSheet } = await load('CameraCaptureSheet.tsx');
  const html = renderToStaticMarkup(h(CameraCaptureSheet, { title: 'Scan receipt', flash: 'on', galleryImage: 'thumb.png' }));

  assert.ok(html.includes('data-camera-sheet'));
  assert.ok(html.includes('data-camera-close'));
  assert.ok(html.includes('data-camera-flash-state="on"'));
  assert.ok(html.includes('bg-white/15 text-amber-300'), 'lit flash chip');
  assert.ok(html.includes('data-camera-frame-active="true"'));
  assert.ok(html.includes('border-blue-400'), 'document edge brackets');
  assert.ok(html.includes('data-camera-hint'));
  assert.ok(html.includes('data-camera-mode="scan"'));
  assert.ok(html.includes('data-camera-mode="photo"'));
  assert.ok(html.includes('data-camera-mode="video"'));
  assert.ok(html.includes('data-camera-mode-active="true"'), 'scan is the default mode');
  assert.ok(html.includes('data-camera-shutter'));
  assert.ok(html.includes('h-[72px] w-[72px]'), 'double-ring shutter size');
  assert.ok(html.includes('src="thumb.png"'), 'gallery thumb');
  assert.ok(!html.includes('getUserMedia'));
});

test('React SSR — CameraCaptureSheet hides the frame when auto detect is off', async () => {
  const { default: CameraCaptureSheet } = await load('CameraCaptureSheet.tsx');
  const html = renderToStaticMarkup(h(CameraCaptureSheet, { autoDetect: false, flash: 'off' }));
  assert.ok(html.includes('data-camera-frame-active="false"'));
  assert.ok(html.includes('opacity-0'));
  assert.ok(html.includes('data-camera-flash-state="off"'));
  assert.ok(html.includes('text-zinc-300 hover:text-white'));
  assert.equal(renderToStaticMarkup(h(CameraCaptureSheet, { open: false })), '');
});
