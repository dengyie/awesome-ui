/**
 * SkuOptionGrid - Vanilla Web Component
 * Usage: <sku-option-grid groups='[{"key":"color","label":"Color","layout":"swatch","options":[...]}]' value='{"color":"black"}' price="$48"></sku-option-grid>
 * Attributes: groups (JSON), value (JSON map), quantity, min-quantity, max-quantity, price, cta-label, no-quantity, disabled
 * Events: select {key,value,values} / quantity-change {quantity} / add {values,quantity}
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

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export class SkuOptionGridElement extends HTMLElement {
  static get observedAttributes() {
    return ['groups', 'value', 'quantity', 'min-quantity', 'max-quantity', 'price', 'cta-label', 'no-quantity', 'disabled'];
  }

  get groups() {
    const list = parseJson(this.getAttribute('groups'), []);
    return Array.isArray(list) ? list.filter((group) => group && group.key) : [];
  }

  set groups(list) {
    this.setAttribute('groups', JSON.stringify(list || []));
  }

  get value() {
    return parseJson(this.getAttribute('value'), {});
  }

  set value(map) {
    this.setAttribute('value', JSON.stringify(map || {}));
  }

  get quantity() {
    const min = this._min;
    const max = this._max;
    const raw = Number(this.getAttribute('quantity'));
    return clamp(Number.isFinite(raw) && raw > 0 ? raw : min, min, max);
  }

  set quantity(next) {
    this.setAttribute('quantity', String(next));
  }

  get _min() {
    // Number(null) === 0 would silently turn a missing attribute into min 0,
    // so distinguish "absent" from "0" explicitly.
    const attr = this.getAttribute('min-quantity');
    const raw = attr === null ? NaN : Number(attr);
    return Number.isFinite(raw) && raw >= 0 ? raw : 1;
  }

  get _max() {
    const attr = this.getAttribute('max-quantity');
    const raw = attr === null ? NaN : Number(attr);
    return Number.isFinite(raw) && raw >= this._min ? raw : 99;
  }

  get _disabled() {
    return this.hasAttribute('disabled');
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

  _optionHtml(group, option, current, disabled) {
    const layout = group.layout === 'swatch' || group.layout === 'card' ? group.layout : 'chip';
    const active = String(option.value) === current;
    const inert = disabled || Boolean(option.disabled);
    const base = 'relative transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed';
    const cls =
      layout === 'swatch'
        ? `h-9 w-9 rounded-full border-2 ${active ? 'border-indigo-600 ring-2 ring-indigo-100 dark:ring-indigo-950' : 'border-zinc-200 dark:border-zinc-700'} ${inert ? 'opacity-40' : ''}`
        : layout === 'card'
          ? `flex flex-col items-center gap-1 rounded-lg border p-1.5 ${active ? 'border-indigo-600 ring-1 ring-indigo-200 dark:ring-indigo-900' : 'border-zinc-200 dark:border-zinc-700'} ${inert ? 'opacity-40' : ''}`
          : `rounded-full border px-3 py-1.5 text-[13px] ${active ? 'border-indigo-600 bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300' : 'border-zinc-200 text-zinc-700 dark:border-zinc-700 dark:text-zinc-300'} ${inert ? 'opacity-40' : ''}`;

    const swatch =
      layout === 'swatch'
        ? `<span aria-hidden="true" class="block h-full w-full rounded-full border border-black/10" style="background-color:${escapeAttribute(option.color || '#d4d4d8')}"></span>`
        : '';
    const media =
      layout === 'card'
        ? option.image
          ? `<img src="${escapeAttribute(option.image)}" alt="" loading="lazy" class="h-14 w-full rounded-md object-cover" />`
          : `<span class="flex h-14 w-full items-center justify-center rounded-md bg-zinc-100 text-zinc-400 dark:bg-zinc-800">${uiIcon('image', { size: 18 })}</span>`
        : '';
    const labelCls =
      layout === 'swatch'
        ? 'sr-only'
        : layout === 'card'
          ? 'w-full truncate text-center text-[11px] text-zinc-700 dark:text-zinc-300'
          : '';
    const caption =
      layout === 'card'
        ? `<span class="text-[10px] text-zinc-400">${option.disabled ? 'Sold out' : escapeAttribute(option.hint || '')}</span>`
        : option.disabled
          ? '<span class="sr-only">Sold out</span>'
          : '';
    const tick = active && layout === 'swatch' ? uiIcon('check', { size: 14, className: 'absolute inset-0 m-auto text-white drop-shadow' }) : '';

    return `<button type="button" data-sku-option="${escapeAttribute(option.value)}" data-sku-selected="${active ? 'true' : 'false'}"
      data-sku-layout="${layout}" aria-pressed="${active ? 'true' : 'false'}" ${inert ? 'disabled' : ''}
      class="${base} ${cls}">${swatch}${media}<span class="${labelCls}">${escapeAttribute(option.label ?? option.value)}</span>${caption}${tick}</button>`;
  }

  render() {
    this._applyHostClass('block');

    const groups = this.groups;
    const value = this.value;
    const disabled = this._disabled;
    const qty = this.quantity;
    const min = this._min;
    const max = this._max;
    const price = this.getAttribute('price') || '';
    const ctaLabel = this.getAttribute('cta-label') || 'Add to cart';
    const showQuantity = !this.hasAttribute('no-quantity');
    const missing = groups.filter((group) => group.required !== false && !value[group.key]);
    const ready = missing.length === 0 && !disabled;

    const groupHtml = groups
      .map((group) => {
        const layout = group.layout === 'swatch' || group.layout === 'card' ? group.layout : 'chip';
        const chosen = (group.options || []).find((option) => String(option.value) === String(value[group.key]));
        const head = chosen
          ? `<span class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">${escapeAttribute(group.label)}:</span>
             <span data-sku-chosen class="text-[13px] text-zinc-600 dark:text-zinc-400">${escapeAttribute(chosen.label ?? chosen.value)}</span>`
          : `<span class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">${escapeAttribute(group.label)}:</span>
             <span data-sku-placeholder class="text-[13px] text-zinc-400 dark:text-zinc-500">Please select</span>`;
        const options = (group.options || [])
          .filter((option) => option && option.value !== undefined)
          .map((option) => this._optionHtml(group, option, String(value[group.key] ?? ''), disabled))
          .join('');
        const soldOutNote =
          layout !== 'card' && (group.options || []).some((option) => option.disabled)
            ? '<p class="mt-1.5 text-[11px] text-zinc-400 dark:text-zinc-500">Sold-out options are disabled.</p>'
            : '';
        return `<div role="group" aria-label="${escapeAttribute(group.label)}" data-sku-group="${escapeAttribute(group.key)}">
          <div class="mb-2 flex items-baseline gap-1.5">${head}</div>
          <div class="${layout === 'card' ? 'grid grid-cols-3 gap-2' : 'flex flex-wrap gap-2'}">${options}</div>
          ${soldOutNote}
        </div>`;
      })
      .join('');

    const quantityHtml = showQuantity
      ? `<div class="flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <span class="text-[13px] font-semibold text-zinc-900 dark:text-zinc-100">Quantity</span>
          <div data-sku-quantity class="inline-flex items-center overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-700">
            <button type="button" data-sku-qty-dec aria-label="Decrease quantity" ${disabled || qty <= min ? 'disabled' : ''}
              class="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900">${uiIcon('minus', { size: 14 })}</button>
            <span data-sku-qty role="status" class="min-w-9 border-x border-zinc-200 px-2 py-1.5 text-center font-mono text-[13px] text-zinc-900 dark:border-zinc-700 dark:text-zinc-100">${qty}</span>
            <button type="button" data-sku-qty-inc aria-label="Increase quantity" ${disabled || qty >= max ? 'disabled' : ''}
              class="px-2.5 py-1.5 text-zinc-600 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-300 dark:hover:bg-zinc-900">${uiIcon('plus', { size: 14 })}</button>
          </div>
        </div>`
      : '';

    const hint = missing.length
      ? `<p data-sku-hint class="text-center text-[11px] text-zinc-400 dark:text-zinc-500">Select ${missing
          .map((group) => String(group.label).toLowerCase())
          .join(' & ')} to continue</p>`
      : '';

    this.innerHTML = `<div data-sku-grid class="space-y-5 rounded-2xl border border-zinc-200 bg-white p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
      ${groupHtml}
      ${quantityHtml}
      <button type="button" data-sku-cta ${ready ? '' : 'disabled'}
        class="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500">${escapeAttribute(
          ctaLabel
        )}${price ? ` &middot; ${escapeAttribute(price)}` : ''}</button>
      ${hint}
    </div>`;

    this.querySelectorAll('[data-sku-option]').forEach((button) => {
      button.addEventListener('click', () => {
        if (disabled) return;
        const groupEl = button.closest('[data-sku-group]');
        const group = groups.find((entry) => String(entry.key) === groupEl?.getAttribute('data-sku-group'));
        const option = (group?.options || []).find(
          (entry) => String(entry.value) === button.getAttribute('data-sku-option')
        );
        if (!group || !option || option.disabled) return;
        const next = { ...this.value, [group.key]: option.value };
        this.value = next;
        this.dispatchEvent(
          new CustomEvent('select', { detail: { key: group.key, value: option.value, values: next } })
        );
      });
    });

    this.querySelector('[data-sku-qty-dec]')?.addEventListener('click', () => {
      if (disabled) return;
      const next = clamp(qty - 1, min, max);
      if (next === qty) return;
      this.quantity = next;
      this.dispatchEvent(new CustomEvent('quantity-change', { detail: { quantity: next } }));
    });
    this.querySelector('[data-sku-qty-inc]')?.addEventListener('click', () => {
      if (disabled) return;
      const next = clamp(qty + 1, min, max);
      if (next === qty) return;
      this.quantity = next;
      this.dispatchEvent(new CustomEvent('quantity-change', { detail: { quantity: next } }));
    });
    this.querySelector('[data-sku-cta]')?.addEventListener('click', () => {
      if (!ready) return;
      this.dispatchEvent(new CustomEvent('add', { detail: { values: this.value, quantity: this.quantity } }));
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('sku-option-grid')) {
  customElements.define('sku-option-grid', SkuOptionGridElement);
}
export default SkuOptionGridElement;
