/**
 * v3.17.0 batch — vanilla behavior tests (jsdom)
 * SeatMap / TicketStub / ActivityRings.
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

const TIERS = JSON.stringify([
  { id: 'extra', label: 'Extra legroom', price: '+$18', tone: 'amber' },
  { id: 'front', label: 'Front cabin', price: '+$32', tone: 'emerald' },
]);

const SEATS = JSON.stringify([
  { id: '1B', tier: 'front' },
  { id: '2D', status: 'occupied' },
  { id: '3A', tier: 'extra', note: 'window' },
]);

test('vanilla — SeatMap selects, fires select and toggles back off', () => {
  const { el, events } = mount(stripComponent('SeatMap.js', 'SeatMapElement'), 'SeatMapElement', 'seat-map', {
    layout: 'ABC|DEF',
    rows: '3',
    seats: SEATS,
    tiers: TIERS,
  });

  assert.equal(el.querySelectorAll('[data-seat-id]').length, 18);
  assert.match(el.innerHTML, /data-seat-legend/);
  assert.match(el.innerHTML, /Unavailable/);

  const seat3A = el.querySelector('[data-seat-id="3A"]');
  assert.match(seat3A.getAttribute('aria-label'), /window/);
  click(el, seat3A);
  assert.equal(el.getAttribute('selected'), '3A');
  const selected = el.querySelector('[data-seat-id="3A"]');
  assert.equal(selected.getAttribute('data-seat-status'), 'selected');
  assert.equal(selected.getAttribute('aria-pressed'), 'true');
  assert.equal(events.length, 1);
  assert.equal(events[0].type, 'select');
  assert.equal(events[0].detail.seatId, '3A');
  assert.equal(events[0].detail.seat.tier, 'extra');
  assert.equal(events[0].detail.previous, null);

  click(el, selected);
  assert.equal(el.hasAttribute('selected'), false);
  assert.equal(events[1].detail.seatId, null);
  assert.equal(events[1].detail.previous, '3A');
});

test('vanilla — SeatMap blocks occupied and disabled seats', () => {
  const { el, events } = mount(stripComponent('SeatMap.js', 'SeatMapElement'), 'SeatMapElement', 'seat-map', {
    layout: 'ABCD',
    rows: '3',
    seats: SEATS,
  });

  const occupied = el.querySelector('[data-seat-id="2D"]');
  assert.ok(occupied.hasAttribute('disabled'));
  assert.equal(occupied.getAttribute('aria-pressed'), 'false');
  click(el, occupied);
  assert.equal(events.length, 0);
  assert.equal(el.hasAttribute('selected'), false);

  el.setAttribute('disabled', '');
  const free = el.querySelector('[data-seat-id="1A"]');
  click(el, free);
  assert.equal(events.length, 0, 'host disabled must suppress selection');
  assert.equal(el.hasAttribute('selected'), false);
});

test('vanilla — SeatMap aisle row labels render and summary reflects the pick', () => {
  const { el } = mount(stripComponent('SeatMap.js', 'SeatMapElement'), 'SeatMapElement', 'seat-map', {
    layout: 'ABC|DEF',
    rows: '5',
    'row-labels': 'aisle',
    seats: SEATS,
    tiers: TIERS,
  });
  assert.equal(el.querySelectorAll('[data-seat-row]').length, 5);
  click(el, el.querySelector('[data-seat-id="2A"]'));
  assert.match(el.innerHTML, /Seat 2A/);
  assert.match(el.innerHTML, /data-seat-summary/);
});

test('vanilla — TicketStub paints deterministic code art and emits action', () => {
  const make = (code) =>
    mount(stripComponent('TicketStub.js', 'TicketStubElement'), 'TicketStubElement', 'ticket-stub', {
      title: 'Paris → Nice',
      brand: 'Air France',
      code,
      'code-label': 'AF7704 14A 2F9K',
      meta: JSON.stringify([{ label: 'Gate', value: 'B12' }, { label: 'Seat', value: '14A', mono: true }]),
      actions: JSON.stringify([{ label: 'Add to Wallet' }, { label: 'Details', variant: 'ghost' }]),
      barcode: '',
    });

  const a = make('AF7704-2026-14A');
  const b = make('AF7704-2026-14A');
  const art = (el) => el.querySelector('[data-ticket-code]').innerHTML;
  assert.equal(art(a.el), art(b.el), 'code art must be reproducible');
  assert.ok(a.el.querySelectorAll('[data-ticket-code] rect').length > 40);

  const c = make('ZZ0001');
  assert.notEqual(art(c.el), art(a.el), 'different codes must paint different patterns');

  assert.match(a.el.innerHTML, /data-ticket-title/);
  assert.equal(a.el.querySelectorAll('[data-ticket-action]').length, 2);
  click(a.el, a.el.querySelector('[data-ticket-action="Add to Wallet"]'));
  assert.equal(a.events.length, 1);
  assert.equal(a.events[0].type, 'action');
  assert.equal(a.events[0].detail.label, 'Add to Wallet');
  assert.equal(a.events[0].detail.index, 0);
});

test('vanilla — TicketStub hides perforation and barcode on request', () => {
  const { el } = mount(stripComponent('TicketStub.js', 'TicketStubElement'), 'TicketStubElement', 'ticket-stub', {
    title: 'Concert',
    'no-perforation': '',
  });
  assert.doesNotMatch(el.innerHTML, /border-dashed/);
  assert.doesNotMatch(el.innerHTML, /data-ticket-code/);
  assert.doesNotMatch(el.innerHTML, /data-ticket-meta/);
});

test('vanilla — ActivityRings draws clamps and legend pct badges', () => {
  const { el } = mount(stripComponent('ActivityRings.js', 'ActivityRingsElement'), 'ActivityRingsElement', 'activity-rings', {
    rings: JSON.stringify([
      { id: 'move', label: 'Move', value: 900, goal: 600, unit: 'kcal', tone: 'rose' },
      { id: 'exercise', label: 'Exercise', value: 12, goal: 30, unit: 'min' },
      { id: 'stand', label: 'Stand', value: 0, goal: 0, tone: 'sky' },
    ]),
    size: '200',
    caption: 'Week 48',
  });

  const rings = [...el.querySelectorAll('[data-ring-id]')];
  assert.equal(rings.length, 3);
  const [move, exercise, stand] = rings.map((g) => g.getAttribute('data-ring-ratio'));
  assert.equal(move, '1.000');
  assert.equal(exercise, '0.400');
  assert.equal(stand, '0.000');
  assert.doesNotMatch(el.innerHTML, /NaN/);

  assert.ok(el.querySelector('svg').getAttribute('width') === '200');
  assert.match(el.innerHTML, />150%</);
  assert.match(el.innerHTML, /Week 48/);
});

test('vanilla — ActivityRings caps at four rings, honours no-legend and empty input', () => {
  const many = mount(stripComponent('ActivityRings.js', 'ActivityRingsElement'), 'ActivityRingsElement', 'activity-rings', {
    rings: JSON.stringify([
      { id: 'a', label: 'A', value: 1, goal: 2 },
      { id: 'b', label: 'B', value: 1, goal: 2 },
      { id: 'c', label: 'C', value: 1, goal: 2 },
      { id: 'd', label: 'D', value: 1, goal: 2 },
      { id: 'e', label: 'E', value: 1, goal: 2 },
    ]),
  });
  assert.equal(many.el.querySelectorAll('[data-ring-id]').length, 4);
  assert.doesNotMatch(many.el.innerHTML, /data-ring-id="e"/);

  const bare = mount(stripComponent('ActivityRings.js', 'ActivityRingsElement'), 'ActivityRingsElement', 'activity-rings', {
    rings: JSON.stringify([{ id: 'a', label: 'A', value: 1, goal: 2 }]),
    'no-legend': '',
  });
  assert.doesNotMatch(bare.el.innerHTML, /data-ring-legend/);

  const empty = mount(stripComponent('ActivityRings.js', 'ActivityRingsElement'), 'ActivityRingsElement', 'activity-rings', {});
  assert.equal(empty.el.innerHTML, '');
});
