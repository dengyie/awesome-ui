/**
 * TicketStub - Vanilla Web Component
 * Usage: <ticket-stub title='Paris → Nice' brand='Air France' meta='[{"label":"Gate","value":"B12"}]'></ticket-stub>
 * Attributes: title, eyebrow, brand, subtitle, meta (JSON), code, code-label, barcode, footnote, tone, no-perforation, actions (JSON), surface-class
 * Events: action {label, index}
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

const TONES = {
  indigo: { top: 'from-indigo-600 via-indigo-700 to-slate-900', accent: 'bg-indigo-600 hover:bg-indigo-500' },
  slate: { top: 'from-slate-700 via-slate-800 to-zinc-900', accent: 'bg-zinc-900 hover:bg-zinc-800' },
  emerald: { top: 'from-emerald-600 via-emerald-700 to-teal-900', accent: 'bg-emerald-600 hover:bg-emerald-500' },
  rose: { top: 'from-rose-600 via-rose-700 to-pink-900', accent: 'bg-rose-600 hover:bg-rose-500' },
  amber: { top: 'from-amber-500 via-orange-600 to-amber-800', accent: 'bg-amber-600 hover:bg-amber-500' },
};

const hash = (value) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const isFinder = (row, col, size) => {
  const inBox = (r0, c0) => {
    const r = row - r0;
    const c = col - c0;
    if (r < 0 || c < 0 || r > 6 || c > 6) return false;
    const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
    return ring === 3 || ring <= 1;
  };
  return inBox(0, 0) || inBox(0, size - 7) || inBox(size - 7, 0);
};

const qrRects = (seedValue) => {
  const dim = 21;
  const step = 84 / dim;
  let state = hash(seedValue) || 0x9e3779b9;
  const rects = [];
  for (let row = 0; row < dim; row += 1) {
    for (let col = 0; col < dim; col += 1) {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      const on = ((state >>> 0) & 1) === 1 || isFinder(row, col, dim);
      if (on) rects.push({ x: col * step, y: row * step, w: step * 0.92, r: step * 0.18 });
    }
  }
  return rects;
};

const bars = (seedValue) => {
  let state = hash(seedValue) || 7;
  return Array.from({ length: 44 }, (_, index) => {
    state = (state * 1103515245 + 12345) >>> 0;
    return { width: 1 + (state % 3), height: 60 + ((index * 37) % 40) };
  });
};

export class TicketStubElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'eyebrow', 'brand', 'subtitle', 'meta', 'code', 'code-label', 'barcode', 'footnote', 'tone', 'no-perforation', 'actions', 'surface-class'];
  }

  connectedCallback() {
    // Capture author children before the first paint - but attributes set before
    // insertion already triggered a render, so never wrap our own markup.
    if (!this._slotCaptured) {
      this._slot = this._rendered ? '' : this.innerHTML.trim();
      this._slotCaptured = true;
    }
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

  get _meta() {
    const list = parseJson(this.getAttribute('meta'), []);
    return Array.isArray(list) ? list.filter((field) => field && field.label) : [];
  }

  get _actions() {
    const list = parseJson(this.getAttribute('actions'), []);
    return Array.isArray(list) ? list.filter((action) => action && action.label) : [];
  }

  render() {
    this._applyHostClass('block w-full max-w-sm');
    const attrs = (name) => this.getAttribute(name) || '';
    const tone = TONES[attrs('tone') || 'indigo'] || TONES.indigo;
    const surface = attrs('surface-class') || 'bg-zinc-50 dark:bg-zinc-950';
    const title = attrs('title');
    const eyebrow = attrs('eyebrow') || 'Boarding pass';
    const brand = attrs('brand');
    const subtitle = attrs('subtitle');
    const footnote = attrs('footnote');
    const code = this.getAttribute('code');
    const codeLabel = attrs('code-label');
    const showCode = code !== null || Boolean(codeLabel);
    const perforated = !this.hasAttribute('no-perforation');
    const meta = this._meta;
    const actions = this._actions;

    const metaHtml = meta.length
      ? `<dl data-ticket-meta class="mt-5 grid gap-4 border-t border-white/15 pt-4" style="grid-template-columns:repeat(${Math.min(
          meta.length,
          4
        )},minmax(0,1fr))">${meta
          .map(
            (field) =>
              `<div><dt class="text-[9px] uppercase tracking-[0.14em] text-white/50">${escapeAttribute(
                field.label
              )}</dt><dd class="mt-1 truncate text-sm font-semibold text-white ${
                field.mono ? 'font-mono tracking-tight' : ''
              }">${escapeAttribute(field.value ?? '')}</dd></div>`
          )
          .join('')}</dl>`
      : '';

    const seedValue = code ?? `${brand}${title}${subtitle}`;
    const codeHtml = showCode
      ? `<svg data-ticket-code role="img" aria-label="Scannable code placeholder" width="84" height="84" viewBox="0 0 84 84" class="shrink-0 rounded-lg bg-white p-1 ring-1 ring-zinc-200 dark:ring-zinc-700">
          <rect width="84" height="84" fill="#ffffff" />
          ${qrRects(seedValue)
            .map(
              (cell) =>
                `<rect x="${cell.x.toFixed(3)}" y="${cell.y.toFixed(3)}" width="${cell.w.toFixed(
                  3
                )}" height="${cell.w.toFixed(3)}" rx="${cell.r.toFixed(3)}" fill="#18181b" />`
            )
            .join('')}
        </svg>`
      : '';

    const barcodeHtml = this.hasAttribute('barcode')
      ? `<div aria-hidden="true" class="mt-3 flex h-8 items-end gap-[1px] overflow-hidden">${bars(seedValue)
          .map((bar) => `<span class="bg-zinc-900 dark:bg-zinc-200" style="width:${bar.width}px;height:${bar.height}%"></span>`)
          .join('')}</div>`
      : '';

    const actionsHtml = actions.length
      ? `<div class="mt-4 flex flex-wrap gap-2">${actions
          .map((action, index) => {
            const ghost = action.variant === 'ghost';
            return `<button type="button" data-ticket-action="${escapeAttribute(action.label)}" data-ticket-index="${index}"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[12px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                ghost
                  ? 'border border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  : `text-white ${tone.accent}`
              }">${escapeAttribute(action.label)}${ghost ? uiIcon('arrow-right', { size: 13 }) : ''}</button>`;
          })
          .join('')}</div>`
      : '';

    const slotHtml = this._slot
      ? `<div class="mt-2 text-[12px] text-zinc-600 dark:text-zinc-300">${this._slot}</div>`
      : '';

    this.innerHTML = `<div class="relative overflow-hidden rounded-3xl border border-zinc-200/60 shadow-sm dark:border-zinc-800">
      <div class="relative bg-gradient-to-br px-5 pb-6 pt-5 text-white ${tone.top}">
        <div class="flex items-center justify-between">
          <span class="inline-flex items-center gap-2">
            <span aria-hidden="true" class="h-2 w-2 rounded-full bg-white/80"></span>
            ${
              brand
                ? `<span class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/80">${escapeAttribute(brand)}</span>`
                : ''
            }
          </span>
          <span data-ticket-eyebrow class="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/80">${escapeAttribute(
            eyebrow
          )}</span>
        </div>
        <p data-ticket-title class="mt-5 text-2xl font-semibold leading-tight tracking-tight">${escapeAttribute(title)}</p>
        ${subtitle ? `<p data-ticket-subtitle class="mt-1 text-[12px] text-white/70">${escapeAttribute(subtitle)}</p>` : ''}
        ${metaHtml}
      </div>

      <div class="relative bg-white px-5 py-5 dark:bg-zinc-900">
        ${
          perforated
            ? `<span aria-hidden="true" class="absolute -top-2.5 left-4 h-5 w-5 rounded-full ${surface}"></span>
               <span aria-hidden="true" class="absolute -top-2.5 right-4 h-5 w-5 rounded-full ${surface}"></span>
               <span aria-hidden="true" class="absolute inset-x-8 top-0 border-t border-dashed border-zinc-200 dark:border-zinc-700"></span>`
            : ''
        }
        <div class="flex items-center gap-4 pt-1">
          ${codeHtml}
          <div class="min-w-0 flex-1">
            ${
              codeLabel
                ? `<p data-ticket-code-label class="break-all font-mono text-[11px] leading-4 text-zinc-500 dark:text-zinc-400">${escapeAttribute(
                    codeLabel
                  )}</p>`
                : ''
            }
            ${slotHtml}
            ${footnote ? `<p class="mt-2 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">${escapeAttribute(footnote)}</p>` : ''}
          </div>
        </div>
        ${barcodeHtml}
        ${actionsHtml}
      </div>
    </div>`;

    this.querySelectorAll('[data-ticket-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const detail = { label: button.getAttribute('data-ticket-action'), index: Number(button.getAttribute('data-ticket-index')) };
        this.dispatchEvent(new CustomEvent('action', { detail }));
      });
    });

    this._rendered = true;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('ticket-stub')) {
  customElements.define('ticket-stub', TicketStubElement);
}
export default TicketStubElement;
