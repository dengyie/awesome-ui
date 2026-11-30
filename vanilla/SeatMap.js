/**
 * SeatMap - Vanilla Web Component
 * Usage: <seat-map layout='ABC|DEF' rows='10' seats='[{"id":"3A","tier":"extra"}]' selected='3A'></seat-map>
 * Attributes: layout, rows, row-start, seats (JSON), tiers (JSON), selected, row-labels, legend, summary, title, subtitle, disabled
 * Events: select {seatId, seat, previous}
 */
import uiIcon from './UiIcon.js';

const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

const parseJson = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
};

// Number(null) === 0, so a missing attribute must not silently become 0.
const intAttr = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  const num = raw === null ? NaN : Number(raw);
  return Number.isFinite(num) ? num : fallback;
};

const TONES = {
  amber: {
    cell: 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    dot: 'bg-amber-300 dark:bg-amber-700',
  },
  emerald: {
    cell: 'border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    dot: 'bg-emerald-300 dark:bg-emerald-700',
  },
  indigo: {
    cell: 'border-indigo-300 bg-indigo-100 text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
    dot: 'bg-indigo-300 dark:bg-indigo-700',
  },
  rose: {
    cell: 'border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    dot: 'bg-rose-300 dark:bg-rose-700',
  },
  zinc: {
    cell: 'border-zinc-200 bg-white text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400',
    dot: 'bg-zinc-200 dark:bg-zinc-700',
  },
};

export class SeatMapElement extends HTMLElement {
  static get observedAttributes() {
    return ['layout', 'rows', 'row-start', 'seats', 'tiers', 'selected', 'row-labels', 'legend', 'summary', 'title', 'subtitle', 'disabled'];
  }

  get layout() {
    return this.getAttribute('layout') || 'ABC|DEF';
  }

  set layout(value) {
    this.setAttribute('layout', value);
  }

  get rows() {
    return Math.max(0, intAttr(this, 'rows', 10));
  }

  get rowStart() {
    return intAttr(this, 'row-start', 1);
  }

  get seats() {
    const list = parseJson(this.getAttribute('seats'), []);
    return Array.isArray(list) ? list.filter((seat) => seat && seat.id) : [];
  }

  set seats(list) {
    this.setAttribute('seats', JSON.stringify(list || []));
  }

  get tiers() {
    const list = parseJson(this.getAttribute('tiers'), []);
    return Array.isArray(list) ? list.filter((tier) => tier && tier.id) : [];
  }

  set tiers(list) {
    this.setAttribute('tiers', JSON.stringify(list || []));
  }

  get selected() {
    return this.getAttribute('selected') || null;
  }

  set selected(id) {
    if (id) this.setAttribute('selected', id);
    else this.removeAttribute('selected');
  }

  get _groups() {
    return this.layout
      .split('|')
      .map((group) => group.replace(/[^A-Za-z0-9]/g, '').split(''))
      .filter((group) => group.length > 0);
  }

  get _labelInAisle() {
    return (this.getAttribute('row-labels') || 'left') === 'aisle' && this._groups.length === 2;
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  _applyHostClass(hostClass) {
    const prev = this._appliedLayout || '';
    let user = this.className || '';
    if (prev && user.startsWith(prev)) user = user.slice(prev.length).trim();
    this._appliedLayout = hostClass;
    const next = `${hostClass}${user ? ` ${user}` : ''}`;
    if (this.className !== next) this.className = next;
  }

  _template() {
    const columns = [];
    if (!this._labelInAisle) columns.push('1.5rem');
    this._groups.forEach((group, index) => {
      if (index > 0) columns.push(this._labelInAisle ? '1.9rem' : '1.1rem');
      group.forEach(() => columns.push('minmax(0, 1fr)'));
    });
    return columns.join(' ');
  }

  _seatInfo(id) {
    return this.seats.find((seat) => String(seat.id) === id) || { id };
  }

  _tierOf(id) {
    const tierId = this._seatInfo(id).tier;
    return tierId ? this.tiers.find((tier) => tier.id === tierId) : undefined;
  }

  _priceOf(id) {
    const info = this._seatInfo(id);
    return info.price ?? this._tierOf(id)?.price;
  }

  _seatClass(id) {
    const info = this._seatInfo(id);
    if (info.status === 'occupied') return 'border-transparent bg-zinc-100 text-zinc-300 dark:bg-zinc-800 dark:text-zinc-600';
    if (this.selected === id) return 'border-indigo-600 bg-indigo-600 text-white shadow-sm dark:border-indigo-500 dark:bg-indigo-500';
    const tone = TONES[this._tierOf(id)?.tone || 'zinc'] || TONES.zinc;
    return `${tone.cell} hover:border-zinc-300 dark:hover:border-zinc-500`;
  }

  _seatHtml(id) {
    const info = this._seatInfo(id);
    const occupied = info.status === 'occupied';
    const active = this.selected === id;
    const price = this._priceOf(id);
    const letter = id.replace(/^\d+/, '');
    const label = `Seat ${id}${price && !occupied ? `, ${price}` : ''}${occupied ? ', unavailable' : ''}${
      info.note ? `, ${info.note}` : ''
    }`;
    const inner = occupied
      ? uiIcon('x', { size: 12 })
      : active
        ? uiIcon('check', { size: 13 })
        : `<span class="text-[9px] uppercase opacity-60">${escapeAttribute(letter)}</span>`;
    const priceHtml = price && !occupied && !active ? `<span class="text-[9px] opacity-80">${escapeAttribute(price)}</span>` : '';
    return `<button type="button" data-seat-id="${escapeAttribute(id)}" data-seat-status="${
      occupied ? 'occupied' : active ? 'selected' : 'available'
    }" data-seat-tier="${escapeAttribute(info.tier || '')}" aria-pressed="${active ? 'true' : 'false'}" aria-label="${escapeAttribute(
      label
    )}" ${this.hasAttribute('disabled') || occupied ? 'disabled' : ''}
      class="flex h-10 flex-col items-center justify-center gap-0.5 rounded-md border text-[10px] font-medium leading-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed ${this._seatClass(
        id
      )}">${inner}${priceHtml}</button>`;
  }

  render() {
    this._applyHostClass('block');
    const template = this._template();
    const groups = this._groups;
    const labels = (row) => `<span class="flex h-10 items-center justify-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500" data-seat-row="${row}">${row}</span>`;

    const header = `${this._labelInAisle ? '' : '<span aria-hidden="true"></span>'}${groups
      .map((group, index) => {
        const lead = index > 0 ? '<span aria-hidden="true"></span>' : '';
        const cells = group
          .map(
            (letter) =>
              `<span class="text-center text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">${escapeAttribute(
                letter
              )}</span>`
          )
          .join('');
        return lead + cells;
      })
      .join('')}`;

    const rows = Array.from({ length: this.rows }, (_, i) => this.rowStart + i).map((row) => {
      const cells = groups
        .map((group, index) => {
          const lead = index > 0 ? (this._labelInAisle ? labels(row) : '<span aria-hidden="true"></span>') : '';
          return lead + group.map((letter) => this._seatHtml(`${row}${letter}`)).join('');
        })
        .join('');
      return `${this._labelInAisle ? '' : labels(row)}${cells}`;
    });

    const tierLegend = this.tiers
      .map((tier) => {
        const tone = TONES[tier.tone || 'zinc'] || TONES.zinc;
        return `<span class="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
          <span aria-hidden="true" class="h-2.5 w-2.5 rounded-sm ${tone.dot}"></span>${escapeAttribute(tier.label)}${
            tier.price ? `<span class="tabular-nums text-zinc-400 dark:text-zinc-500">${escapeAttribute(tier.price)}</span>` : ''
          }
        </span>`;
      })
      .join('');
    const occupiedLegend = this.seats.some((seat) => seat.status === 'occupied')
      ? `<span class="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-400">
          <span aria-hidden="true" class="flex h-2.5 w-2.5 items-center justify-center rounded-sm bg-zinc-200 text-[7px] text-zinc-400 dark:bg-zinc-700">&times;</span>Unavailable
        </span>`
      : '';
    const showLegend =
      !this.hasAttribute('no-legend') && (this.tiers.length > 0 || this.seats.some((seat) => seat.status === 'occupied'));

    const title = this.getAttribute('title');
    const subtitle = this.getAttribute('subtitle');
    const headerHtml =
      title || subtitle
        ? `<div class="mb-3">${
            title ? `<p class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">${escapeAttribute(title)}</p>` : ''
          }${
            subtitle ? `<p class="text-[11px] text-zinc-500 dark:text-zinc-400">${escapeAttribute(subtitle)}</p>` : ''
          }</div>`
        : '';

    const activeId = this.selected;
    const activeTier = activeId ? this._tierOf(activeId) : undefined;
    const activePrice = activeId ? this._priceOf(activeId) : undefined;
    const summary = this.hasAttribute('no-summary')
      ? ''
      : `<div data-seat-summary class="mt-3 flex items-center justify-between rounded-xl bg-zinc-50 px-3 py-2 text-[12px] dark:bg-zinc-900">${
          activeId
            ? `<span class="text-zinc-600 dark:text-zinc-300">Seat <span class="font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(
                activeId
              )}</span>${activeTier ? ` &middot; ${escapeAttribute(activeTier.label)}` : ''}</span>
               <span class="font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">${escapeAttribute(activePrice || 'Included')}</span>`
            : '<span class="text-zinc-400 dark:text-zinc-500">Tap a seat to select it</span>'
        }</div>`;

    this.innerHTML = `<div class="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
      ${headerHtml}
      <div class="mb-1.5 grid items-end gap-x-1" style="grid-template-columns:${template}">${header}</div>
      <div class="grid gap-x-1 gap-y-1.5" style="grid-template-columns:${template}" role="group" aria-label="Cabin seat map">${rows.join(
        ''
      )}</div>
      ${
        showLegend
          ? `<div data-seat-legend class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">${tierLegend}${occupiedLegend}</div>`
          : ''
      }
      ${summary}
    </div>`;

    this.querySelectorAll('[data-seat-id]').forEach((button) => {
      button.addEventListener('click', () => {
        if (this.hasAttribute('disabled')) return;
        const id = button.getAttribute('data-seat-id');
        const info = this._seatInfo(id);
        if (info.status === 'occupied') return;
        const previous = this.selected;
        const next = previous === id ? null : id;
        this.selected = next;
        this.dispatchEvent(new CustomEvent('select', { detail: { seatId: next, seat: next ? info : null, previous } }));
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('seat-map')) {
  customElements.define('seat-map', SeatMapElement);
}
export default SeatMapElement;
