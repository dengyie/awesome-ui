/**
 * v3.11.0 batch — React SSR smoke tests
 * InsightReviewQueue, VersionHistoryPanel.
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n65.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

test('React SSR — InsightReviewQueue rows, sources rail and credit usage', async () => {
  const { default: InsightReviewQueue } = await load('InsightReviewQueue.tsx');
  const html = renderToStaticMarkup(
    h(InsightReviewQueue, {
      title: 'Autopilot review',
      sources: [
        { id: 'widget', name: 'Feedback widget' },
        { id: 'emails', name: 'Support inbox', paused: true },
      ],
      suggestions: [
        { id: 's1', sourceId: 'widget', sourceName: 'Feedback widget', rawExcerpt: 'Wish export had CSV.', insight: 'Add CSV export to share menu', confidence: 92 },
      ],
      creditUsage: { used: 82, total: 100 },
    })
  );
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
  assert.ok(html.includes('Make idea'));
  assert.ok(html.includes('Move insight'));
  assert.ok(html.includes('Delete'));
  assert.ok(html.includes('Add source'));
  assert.ok(!html.includes('data-insight-review-empty'));
});

test('React SSR — InsightReviewQueue empty queue shows caught-up line', async () => {
  const { default: InsightReviewQueue } = await load('InsightReviewQueue.tsx');
  const html = renderToStaticMarkup(h(InsightReviewQueue, {}));
  assert.ok(html.includes('data-insight-review-empty'));
  assert.ok(html.includes('All caught up'));
});

test('React SSR — VersionHistoryPanel rows, current badge and preview', async () => {
  const { default: VersionHistoryPanel } = await load('VersionHistoryPanel.tsx');
  const html = renderToStaticMarkup(
    h(VersionHistoryPanel, {
      title: 'Version history',
      versions: [
        { id: 'v2', author: 'Alex Smith', initials: 'AS', time: '2 minutes ago', summary: 'Tightened the hero copy.', current: true },
        { id: 'v1', author: 'Pattie Gon', time: '1 hour ago', summary: 'Reworked the checklist layout.' },
      ],
    })
  );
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

test('React SSR — VersionHistoryPanel empty versions shows empty text', async () => {
  const { default: VersionHistoryPanel } = await load('VersionHistoryPanel.tsx');
  const html = renderToStaticMarkup(h(VersionHistoryPanel, {}));
  assert.ok(html.includes('data-version-history-empty'));
  assert.ok(html.includes('No versions yet'));
});
