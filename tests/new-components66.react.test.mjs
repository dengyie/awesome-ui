/**
 * v3.12.0 batch — React SSR smoke tests
 * DataTable inline cell editing enhancement (v4.2.0 candidate 3, Clay pattern).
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n66.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

const ROWS = [
  { model: 'Claude Sonnet 4.5', price: '$3.00' },
  { model: 'GPT-4o', price: '$2.50' },
];

test('React SSR — DataTable editable columns render dotted-underline affordance', async () => {
  const { default: DataTable } = await load('DataTable.tsx');
  const html = renderToStaticMarkup(
    h(DataTable, {
      columns: [
        { key: 'model', label: 'Model' },
        { key: 'price', label: 'Input / 1M', align: 'right' },
      ],
      rows: ROWS,
      editableColumns: ['price'],
    })
  );
  assert.ok(html.includes('data-cell-editable="price"'));
  assert.ok(html.includes('Click to edit'));
  assert.ok(html.includes('$3.00'));
  assert.ok(!html.includes('data-cell-input'), 'no input before user clicks');
  // non-editable column has no affordance
  assert.ok(!html.includes('data-cell-editable="model"'));
});

test('React SSR — DataTable without editableColumns unchanged (backward compat)', async () => {
  const { default: DataTable } = await load('DataTable.tsx');
  const html = renderToStaticMarkup(
    h(DataTable, {
      columns: [{ key: 'model', label: 'Model' }],
      rows: ROWS,
    })
  );
  assert.ok(!html.includes('data-cell-editable'));
  assert.ok(html.includes('GPT-4o'));
});
