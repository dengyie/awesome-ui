/**
 * v3.16.0 batch — vanilla behavior tests (jsdom)
 * SkuOptionGrid / PermissionPrimerSheet / CameraCaptureSheet.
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

// UiIcon.js already declares escapeAttribute in the same scope, so drop the component copy.
const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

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
  el.dispatchEvent = ((orig) => (evt) => {
    events.push(evt);
    return orig.call(el, evt);
  })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const click = (el, node) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

const keys = (el, key) =>
  el.ownerDocument.dispatchEvent(
    new el.ownerDocument.defaultView.KeyboardEvent('keydown', { key, bubbles: true })
  );

const GROUPS = JSON.stringify([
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
    ],
  },
]);

test('vanilla — SkuOptionGrid selects an option, gates the CTA and fires select', () => {
  const { el, events } = mount(stripComponent('SkuOptionGrid.js', 'SkuOptionGridElement'), 'SkuOptionGridElement', 'sku-option-grid', {
    groups: GROUPS,
    value: JSON.stringify({ color: 'black' }),
    price: '$48.00',
    'max-quantity': '3',
  });

  assert.ok(el.innerHTML.includes('data-sku-grid'));
  assert.ok(el.innerHTML.includes('data-sku-group="color"'));
  assert.ok(el.innerHTML.includes('data-sku-group="size"'));
  assert.ok(el.innerHTML.includes('Black'));
  assert.ok(el.innerHTML.includes('data-sku-placeholder'), 'size unselected');
  assert.ok(el.querySelector('[data-sku-option="navy"]').hasAttribute('disabled'), 'sold-out swatch disabled');
  assert.ok(el.querySelector('[data-sku-cta]').hasAttribute('disabled'), 'CTA gated');

  click(el, el.querySelector('[data-sku-option="sand"]'));
  assert.equal(JSON.parse(el.getAttribute('value')).color, 'sand', 'value attribute updated');
  const select = events.find((e) => e.type === 'select');
  assert.ok(select, 'select event fired');
  assert.deepEqual(select.detail, { key: 'color', value: 'sand', values: { color: 'sand' } });

  click(el, el.querySelector('[data-sku-cta]'));
  assert.equal(events.filter((e) => e.type === 'add').length, 0, 'CTA still gated without size');

  click(el, el.querySelector('[data-sku-qty-inc]'));
  click(el, el.querySelector('[data-sku-qty-inc]'));
  click(el, el.querySelector('[data-sku-qty-inc]'));
  assert.equal(el.getAttribute('quantity'), '3', 'quantity clamped to max');
  assert.equal(el.querySelector('[data-sku-qty]').textContent.trim(), '3');
  assert.ok(el.querySelector('[data-sku-qty-inc]').hasAttribute('disabled'), 'inc disabled at max');
  assert.equal(events.filter((e) => e.type === 'quantity-change').length, 2, 'only real changes emit');
});

test('vanilla — SkuOptionGrid fires add with values and quantity when complete', () => {
  const { el, events } = mount(stripComponent('SkuOptionGrid.js', 'SkuOptionGridElement'), 'SkuOptionGridElement', 'sku-option-grid', {
    groups: GROUPS,
    value: JSON.stringify({ color: 'black', size: 'm' }),
    'no-quantity': '',
  });

  assert.ok(!el.innerHTML.includes('data-sku-quantity'), 'no-quantity hides the stepper');
  assert.ok(!el.querySelector('[data-sku-hint]'), 'no hint when ready');

  click(el, el.querySelector('[data-sku-cta]'));
  const add = events.find((e) => e.type === 'add');
  assert.ok(add, 'add event fired');
  assert.deepEqual(add.detail, { values: { color: 'black', size: 'm' }, quantity: 1 });
});

test('vanilla — PermissionPrimerSheet renders, remembers the checkbox and fires allow/dismiss', () => {
  const { el, events } = mount(
    stripComponent('PermissionPrimerSheet.js', 'PermissionPrimerSheetElement'),
    'PermissionPrimerSheetElement',
    'permission-primer-sheet',
    {
      open: '',
      permission: 'Location',
      benefits: JSON.stringify(['Find stores near you']),
      'ask-again': '',
    }
  );

  assert.ok(el.innerHTML.includes('data-primer-sheet'));
  assert.ok(el.innerHTML.includes('Allow Location?'));
  assert.ok(el.innerHTML.includes('Find stores near you'));
  assert.ok(el.innerHTML.includes('data-primer-checkbox'));

  const checkbox = el.querySelector('[data-primer-checkbox]');
  checkbox.checked = true;
  checkbox.dispatchEvent(new el.ownerDocument.defaultView.Event('change', { bubbles: true }));
  assert.equal(el.checked, true, 'checked state synced');
  const changed = events.find((e) => e.type === 'dont-ask-again-change');
  assert.equal(changed.detail.checked, true);

  click(el, el.querySelector('[data-primer-allow]'));
  const allow = events.find((e) => e.type === 'allow');
  assert.equal(allow.detail.dontAskAgain, true, 'allow carries the remembered choice');

  click(el, el.querySelector('[data-primer-dismiss]'));
  assert.ok(events.some((e) => e.type === 'dismiss'));
});

test('vanilla — PermissionPrimerSheet dismisses on Escape and renders nothing when closed', () => {
  const { el, events } = mount(
    stripComponent('PermissionPrimerSheet.js', 'PermissionPrimerSheetElement'),
    'PermissionPrimerSheetElement',
    'permission-primer-sheet',
    { open: '', title: 'Turn on notifications', variant: 'centered' }
  );
  assert.ok(el.innerHTML.includes('data-primer-variant="centered"'));
  keys(el, 'Escape');
  assert.ok(events.some((e) => e.type === 'dismiss'), 'Escape fires dismiss');

  const closed = mount(
    stripComponent('PermissionPrimerSheet.js', 'PermissionPrimerSheetElement'),
    'PermissionPrimerSheetElement',
    'permission-primer-sheet'
  );
  assert.equal(closed.el.innerHTML, '');
});

test('vanilla — CameraCaptureSheet wires flash, mode, capture and close', () => {
  const { el, events } = mount(
    stripComponent('CameraCaptureSheet.js', 'CameraCaptureSheetElement'),
    'CameraCaptureSheetElement',
    'camera-capture-sheet',
    { open: '', title: 'Scan receipt' }
  );

  assert.ok(el.innerHTML.includes('data-camera-sheet'));
  assert.ok(el.innerHTML.includes('data-camera-frame-active="true"'));
  assert.ok(el.innerHTML.includes('border-blue-400'), 'edge brackets');
  assert.equal(el.querySelector('[data-camera-mode="scan"]').getAttribute('data-camera-mode-active'), 'true');
  assert.ok(el.innerHTML.includes('h-[72px] w-[72px]'), 'double-ring shutter');

  click(el, el.querySelector('[data-camera-flash]'));
  assert.equal(events.find((e) => e.type === 'flash-toggle').detail.flash, 'on');

  click(el, el.querySelector('[data-camera-mode="photo"]'));
  assert.equal(events.find((e) => e.type === 'mode-change').detail.mode, 'photo');

  click(el, el.querySelector('[data-camera-shutter]'));
  assert.ok(events.some((e) => e.type === 'capture'), 'shutter fires exactly once');
  assert.equal(events.filter((e) => e.type === 'capture').length, 1);

  click(el, el.querySelector('[data-camera-gallery]'));
  assert.ok(events.some((e) => e.type === 'gallery'));

  click(el, el.querySelector('[data-camera-close]'));
  assert.ok(events.some((e) => e.type === 'close'));
});

test('vanilla — CameraCaptureSheet auto-off hides the frame; closed renders nothing', () => {
  const { el } = mount(
    stripComponent('CameraCaptureSheet.js', 'CameraCaptureSheetElement'),
    'CameraCaptureSheetElement',
    'camera-capture-sheet',
    { open: '', 'no-auto': '' }
  );
  assert.ok(el.innerHTML.includes('data-camera-frame-active="false"'));
  assert.ok(el.innerHTML.includes('opacity-0'));

  const closed = mount(
    stripComponent('CameraCaptureSheet.js', 'CameraCaptureSheetElement'),
    'CameraCaptureSheetElement',
    'camera-capture-sheet'
  );
  assert.equal(closed.el.innerHTML, '');
});
