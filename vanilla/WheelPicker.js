/**
 * WheelPicker - Vanilla Web Component
 * Usage: <wheel-picker title="Departure" columns='[{"key":"day","options":[...]}]'></wheel-picker>
 * Attributes: columns (JSON array), value (JSON map), title, cancel-text, done-text
 * Events: column-change (detail: { key, value, values }), done (detail: { values }), cancel
 */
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
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
};

const WINDOW = 2;
const ROW = 32;

export class WheelPickerElement extends HTMLElement {
  static get observedAttributes() {
    return ['columns', 'value', 'title', 'cancel-text', 'done-text'];
  }

  get columns() {
    const list = parseJson(this.getAttribute('columns'), []);
    return Array.isArray(list) ? list.filter((column) => column && column.key) : [];
  }

  set columns(list) {
    this.setAttribute('columns', JSON.stringify(list || []));
  }

  get value() {
    const map = parseJson(this.getAttribute('value'), {});
    return map && typeof map === 'object' && !Array.isArray(map) ? map : {};
  }

  set value(map) {
    this.setAttribute('value', JSON.stringify(map || {}));
  }

  /** Resolved per-column values: explicit value, else the column's first option. */
  get resolvedValues() {
    const current = this.value;
    const next = {};
    this.columns.forEach((column) => {
      const options = Array.isArray(column.options) ? column.options : [];
      const candidate = current[column.key];
      const known = options.some((option) => option.value === candidate);
      next[column.key] = known ? String(candidate) : options[0] ? String(options[0].value) : '';
    });
    return next;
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

  _columnHtml(column, selectedValue) {
    const options = Array.isArray(column.options) ? column.options : [];
    const selectedIndex = Math.max(
      0,
      options.findIndex((option) => String(option.value) === selectedValue)
    );
    const start = Math.max(0, selectedIndex - WINDOW);
    const end = Math.min(options.length, selectedIndex + WINDOW + 1);

    const rows = options
      .slice(start, end)
      .map((option, offset) => {
        const distance = Math.abs(start + offset - selectedIndex);
        const active = distance === 0;
        const opacity = active ? 1 : distance === 1 ? 0.55 : 0.3;
        return `<button type="button" role="option" aria-selected="${active ? 'true' : 'false'}"
          data-wheel-option="${escapeAttribute(option.value)}" data-wheel-selected="${active ? 'true' : 'false'}"
          style="height:${ROW}px;opacity:${opacity}"
          class="w-full truncate rounded-md px-1 text-center text-[13px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
            active
              ? 'font-semibold text-zinc-900 dark:text-zinc-100'
              : 'font-normal text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200'
          }">${escapeAttribute(option.label ?? option.value)}</button>`;
      })
      .join('');

    return `<div data-wheel-column="${escapeAttribute(column.key)}" role="listbox" aria-label="${escapeAttribute(column.label || column.key)}"
      class="relative z-[1] flex w-20 shrink-0 flex-col justify-center" style="height:${(WINDOW * 2 + 1) * ROW}px">${rows}</div>`;
  }

  render() {
    this._applyHostClass('block');

    const columns = this.columns;
    const values = this.resolvedValues;
    const title = this.getAttribute('title') || '';
    const cancelText = this.getAttribute('cancel-text') || 'Cancel';
    const doneText = this.getAttribute('done-text') || 'Done';
    const hasLabels = columns.some((column) => column.label);

    this.innerHTML = `<div data-wheel-picker role="group" aria-label="${escapeAttribute(title || 'Picker')}"
      class="w-full max-w-sm overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900">
      <div class="flex items-center justify-between border-b border-zinc-100 px-3 py-2 dark:border-zinc-800">
        <button type="button" data-wheel-cancel class="rounded-lg px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/60">${escapeAttribute(cancelText)}</button>
        ${title ? `<span data-wheel-title class="text-xs font-semibold text-zinc-700 dark:text-zinc-200">${escapeAttribute(title)}</span>` : ''}
        <button type="button" data-wheel-done class="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-indigo-400 dark:hover:bg-indigo-950/40">${escapeAttribute(doneText)}</button>
      </div>

      <div class="relative flex items-start justify-center gap-1 px-3 py-2">
        <span data-wheel-band aria-hidden="true" class="pointer-events-none absolute inset-x-3 top-1/2 h-8 -translate-y-1/2 rounded-md border-y border-zinc-200 bg-zinc-50/80 dark:border-zinc-700 dark:bg-zinc-800/60"></span>
        ${columns.map((column) => this._columnHtml(column, values[column.key])).join('')}
      </div>

      ${
        hasLabels
          ? `<div class="flex justify-center gap-1 px-3 pb-3">${columns
              .map(
                (column) =>
                  `<span data-wheel-column-label="${escapeAttribute(column.key)}" class="w-20 shrink-0 truncate text-center text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">${escapeAttribute(column.label || '')}</span>`
              )
              .join('')}</div>`
          : ''
      }

      <span data-wheel-value aria-hidden="true" class="sr-only">${escapeAttribute(
        columns.map((column) => `${column.key}:${values[column.key]}`).join(' ')
      )}</span>
    </div>`;

    this.querySelector('[data-wheel-cancel]').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('cancel'));
    });

    this.querySelector('[data-wheel-done]').addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('done', { detail: { values: this.resolvedValues } }));
    });

    this.querySelectorAll('[data-wheel-column]').forEach((columnEl) => {
      const key = columnEl.getAttribute('data-wheel-column');
      columnEl.querySelectorAll('[data-wheel-option]').forEach((optionEl) => {
        optionEl.addEventListener('click', () => {
          if (optionEl.getAttribute('data-wheel-selected') === 'true') return;
          const next = { ...this.resolvedValues, [key]: optionEl.getAttribute('data-wheel-option') };
          this.value = next;
          this.dispatchEvent(
            new CustomEvent('column-change', {
              detail: { key, value: next[key], values: next },
            })
          );
        });
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('wheel-picker')) {
  customElements.define('wheel-picker', WheelPickerElement);
}
export default WheelPickerElement;
