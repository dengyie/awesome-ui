/**
 * v3.14.0 batch — React SSR smoke tests
 * InboxList time-bucket group headers enhancement.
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n68.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

const MESSAGES = [
  { id: 1, sender: 'GoDaddy', subject: 'Refund request', dateLabel: 'AUG 26', unread: true, bucket: 'Yesterday' },
  { id: 2, sender: 'Roger', subject: 'Research less', dateLabel: 'AUG 21', bucket: 'Yesterday' },
  { id: 3, sender: 'Maggie', subject: 'Welcome', dateLabel: 'AUG 19', bucket: 'Last 7 days' },
  { id: 4, sender: 'Stripe', subject: 'Invoice', dateLabel: 'AUG 14', bucket: 'Last 30 days' },
];

test('React SSR — InboxList bucket headers render at group boundaries', async () => {
  const { default: InboxList } = await load('InboxList.tsx');
  const html = renderToStaticMarkup(h(InboxList, { messages: MESSAGES }));
  assert.equal(html.split('data-inbox-bucket=').length - 1, 3, '3 distinct buckets -> 3 headers');
  assert.ok(html.includes('data-inbox-bucket="Yesterday"'));
  assert.ok(html.includes('data-inbox-bucket="Last 7 days"'));
  assert.ok(html.includes('data-inbox-bucket="Last 30 days"'));
  assert.ok(html.includes('uppercase tracking-wide'), 'header style');
});

test('React SSR — InboxList without buckets stays flat (backward compat)', async () => {
  const { default: InboxList } = await load('InboxList.tsx');
  const html = renderToStaticMarkup(
    h(InboxList, {
      messages: MESSAGES.map(({ bucket, ...rest }) => rest),
    })
  );
  assert.ok(!html.includes('data-inbox-bucket'), 'no headers without bucket fields');
  assert.ok(html.includes('GoDaddy'), 'rows still render');
});
