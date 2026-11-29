/**
 * v3.13.0 batch — React SSR smoke tests
 * SkeletonChatScreen.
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
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n67.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;

test('React SSR — SkeletonChatScreen two-pane renders list rows and thread bubbles', async () => {
  const { default: SkeletonChatScreen } = await load('SkeletonChatScreen.tsx');
  const html = renderToStaticMarkup(
    h(SkeletonChatScreen, { variant: 'two-pane', listRows: 5, threadRows: 4 })
  );
  assert.ok(html.includes('data-skeleton-chat'));
  assert.ok(html.includes('data-skeleton-chat-variant="two-pane"'));
  assert.ok(html.includes('aria-hidden="true"'));
  assert.ok(html.includes('data-skeleton-chat-list'));
  assert.ok(html.includes('data-skeleton-chat-thread'));
  assert.equal(html.split('data-skeleton-chat-row=').length - 1, 5, '5 list rows');
  assert.equal(html.split('data-skeleton-chat-message=').length - 1, 4, '4 thread messages');
  assert.ok(html.includes('animate-pulse'), 'pulse animation on by default');
});

test('React SSR — SkeletonChatScreen variants and animated toggle', async () => {
  const { default: SkeletonChatScreen } = await load('SkeletonChatScreen.tsx');
  const thread = renderToStaticMarkup(h(SkeletonChatScreen, { variant: 'thread', threadRows: 2 }));
  assert.ok(thread.includes('data-skeleton-chat-variant="thread"'));
  assert.ok(thread.includes('data-skeleton-chat-thread'));
  assert.ok(!thread.includes('data-skeleton-chat-list'), 'thread variant omits list');
  const list = renderToStaticMarkup(h(SkeletonChatScreen, { variant: 'list', listRows: 3 }));
  assert.ok(list.includes('data-skeleton-chat-list'));
  assert.ok(!list.includes('data-skeleton-chat-thread'), 'list variant omits thread');
  const still = renderToStaticMarkup(h(SkeletonChatScreen, { variant: 'thread', animated: false, threadRows: 2 }));
  assert.ok(!still.includes('animate-pulse'), 'animated=false disables pulse');
});
