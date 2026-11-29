/**
 * v3.12.0 batch — vanilla behavior tests (jsdom)
 * DataTable inline cell editing enhancement.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const uiIconSource = readFileSync(join(root, 'vanilla/UiIcon.js'), 'utf8')
  .replace(/^export default uiIcon;\s*$/m, '')
  .replace(/^export function uiIcon/m, 'function uiIcon');

const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

const tableSource = stripComponent('DataTable.js', 'DataTableElement');

function mount(source, className, tag, attrs = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'https://localhost/',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const factory = new Function(
    'customElements',
    'HTMLElement',
    'CustomEvent',
    'document',
    `${uiIconSource}\n${source}\nreturn ${className};`
  );
  const Klass = factory(window.customElements, window.HTMLElement, window.CustomEvent, window.document);
  if (!window.customElements.get(tag)) {
    window.customElements.define(tag, Klass);
  }
  const el = new Klass();
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  window.document.body.appendChild(el);
  const events = [];
  el.dispatchEvent = ((orig) => (evt) => { events.push(evt); return orig.call(el, evt); })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const keydown = (el, node, key) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.KeyboardEvent('keydown', { key, bubbles: true }));

const COLUMNS = [
  { key: 'model', label: 'Model' },
  { key: 'price', label: 'Input / 1M', align: 'right' },
];
const ROWS = [
  { model: 'Claude Sonnet 4.5', price: '$3.00' },
  { model: 'GPT-4o', price: '$2.50' },
];

const wire = (el) => {
  el.columns = COLUMNS;
  el.rows = ROWS;
  el.editableColumns = ['price'];
  return el;
};

test('vanilla — DataTable editable cells render affordance, non-editable stay plain', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  assert.equal(el.querySelectorAll('[data-cell-editable="price"]').length, 2);
  assert.equal(el.querySelectorAll('[data-cell-editable="model"]').length, 0);
  assert.ok(el.querySelector('[data-cell-editable="price"]').textContent.includes('$3.00'));
  assert.equal(el.querySelector('[data-cell-input]'), null, 'no input before click');
});

test('vanilla — DataTable click switches cell to input with current value', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  assert.ok(input, 'input rendered after click');
  assert.equal(input.value, '$3.00');
  assert.equal(input.getAttribute('aria-label'), 'Edit Input / 1M');
});

test('vanilla — DataTable Enter commits, fires cell-commit and applies edit overlay', () => {
  const { el, events } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  input.value = '$3.50';
  input.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
  keydown(el, input, 'Enter');
  const evt = events.find((e) => e.type === 'cell-commit');
  assert.ok(evt, 'cell-commit fired');
  assert.deepEqual(
    { rowIndex: evt.detail.rowIndex, key: evt.detail.key, value: evt.detail.value },
    { rowIndex: 0, key: 'price', value: '$3.50' }
  );
  assert.equal(evt.detail.row.model, 'Claude Sonnet 4.5');
  assert.equal(el.querySelector('[data-cell-input]'), null, 'input closed after commit');
  const cell = el.querySelector('[data-cell-row="0"][data-cell-editable="price"]');
  assert.equal(cell.textContent, '$3.50', 'edit overlay applied to displayed value');
});

test('vanilla — DataTable blur commits draft', () => {
  const { el, events } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="1"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  input.value = '$2.75';
  input.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
  input.dispatchEvent(new el.ownerDocument.defaultView.FocusEvent('blur'));
  const evt = events.find((e) => e.type === 'cell-commit');
  assert.ok(evt);
  assert.equal(evt.detail.value, '$2.75');
  assert.equal(evt.detail.rowIndex, 1);
});

test('vanilla — DataTable Escape cancels without commit', () => {
  const { el, events } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  input.value = 'junk';
  input.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
  keydown(el, input, 'Escape');
  assert.equal(events.find((e) => e.type === 'cell-commit'), undefined, 'no commit on Esc');
  assert.equal(el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').textContent, '$3.00', 'original value intact');
});

test('vanilla — DataTable edits survive sorting (row-reference keyed overlay)', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="1"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  input.value = '$2.75';
  input.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
  keydown(el, input, 'Enter');
  // sort by price asc: edited GPT-4o ($2.75) moves first; edit overlay follows the row
  el.querySelector('[data-sort="price"]').click();
  const firstCell = el.querySelector('[data-cell-row="1"][data-cell-editable="price"]');
  assert.equal(firstCell.textContent, '$2.75', 'edited value travels with its row after sort');
  assert.ok(
    firstCell.closest('tr').querySelector('td:nth-child(1)').textContent.includes('GPT-4o'),
    'edited row is now first after asc sort'
  );
});

test('vanilla — DataTable attribute-based editable-columns works without property', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table', {
    columns: JSON.stringify(COLUMNS),
    rows: JSON.stringify(ROWS),
    'editable-columns': 'price',
  });
  assert.equal(el.querySelectorAll('[data-cell-editable="price"]').length, 2);
  el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').click();
  assert.ok(el.querySelector('[data-cell-input="price"]'), 'attribute path opens editor too');
});

test('vanilla — DataTable without editableColumns has no affordance (backward compat)', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table');
  el.columns = COLUMNS;
  el.rows = ROWS;
  assert.equal(el.querySelectorAll('[data-cell-editable]').length, 0);
  assert.ok(el.querySelector('[data-sort="model"]'), 'sort still works');
});

test('vanilla — DataTable cell input escapes html injection', () => {
  const { el } = mount(tableSource, 'DataTableElement', 'data-table');
  wire(el);
  el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').click();
  const input = el.querySelector('[data-cell-input="price"]');
  input.value = '<img onerror=1>';
  input.dispatchEvent(new el.ownerDocument.defaultView.Event('input', { bubbles: true }));
  keydown(el, input, 'Enter');
  assert.equal(el.querySelector('img'), null);
  assert.ok(el.querySelector('[data-cell-row="0"][data-cell-editable="price"]').innerHTML.includes('&lt;img'));
});
