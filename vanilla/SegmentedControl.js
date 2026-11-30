/**
 * SegmentedControl - Vanilla Web Component
 * Usage: <segmented-control options='[{"value":"week","label":"Week"}]' value="week"></segmented-control>
 * Attributes: options (JSON array), value, variant (pill|underline), size (sm|md), disabled, full-width, aria-label
 * Events: change (detail: { value })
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

const parseOptions = (raw) => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((option) => option && option.value !== undefined) : [];
  } catch {
    return [];
  }
};

export class SegmentedControlElement extends HTMLElement {
  static get observedAttributes() {
    return ['options', 'value', 'variant', 'size', 'disabled', 'full-width', 'aria-label'];
  }

  get options() {
    return parseOptions(this.getAttribute('options'));
  }

  set options(list) {
    this.setAttribute('options', JSON.stringify(list || []));
  }

  get value() {
    const options = this.options;
    const raw = this.getAttribute('value');
    if (raw && options.some((option) => String(option.value) === raw)) return raw;
    return options[0] ? String(options[0].value) : '';
  }

  set value(next) {
    this.setAttribute('value', next);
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

  _badgeHtml(option, active, variant) {
    if (option.badge === undefined || option.badge === null) return '';
    const tone =
      variant === 'underline'
        ? active
          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
          : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
        : active
          ? 'bg-zinc-100 dark:bg-zinc-800'
          : 'bg-white/70 dark:bg-zinc-700/50 text-zinc-500';
    return `<span class="rounded-full px-1.5 py-px font-mono text-[10px] ${tone}">${escapeAttribute(option.badge)}</span>`;
  }

  _optionHtml(option, current, variant, size, disabled) {
    const active = String(option.value) === current;
    const icon = option.icon ? uiIcon(option.icon, { size: 14 }) : '';
    const badge = this._badgeHtml(option, active, variant);
    const label = escapeAttribute(option.label ?? option.value);

    if (variant === 'underline') {
      return `<button type="button" role="radio" aria-checked="${active ? 'true' : 'false'}"
        data-segment="${escapeAttribute(option.value)}" data-segment-active="${active ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}
        class="inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
          active
            ? 'border-indigo-600 text-zinc-900 dark:border-indigo-400 dark:text-zinc-100'
            : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
        } ${disabled ? 'cursor-not-allowed opacity-50' : ''}">${icon}${label}${badge}</button>`;
    }

    return `<button type="button" role="radio" aria-checked="${active ? 'true' : 'false'}"
      data-segment="${escapeAttribute(option.value)}" data-segment-active="${active ? 'true' : 'false'}" ${disabled ? 'disabled' : ''}
      class="relative z-[1] flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
        active
          ? 'text-zinc-900 dark:text-zinc-100'
          : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
      } ${size === 'sm' ? 'h-7 px-2.5' : 'h-8 px-3.5'} ${disabled ? 'cursor-not-allowed opacity-50' : ''}">${icon}${label}${badge}</button>`;
  }

  render() {
    this._applyHostClass('block');

    const options = this.options;
    const current = this.value;
    const variant = this.getAttribute('variant') === 'underline' ? 'underline' : 'pill';
    const size = this.getAttribute('size') === 'sm' ? 'sm' : 'md';
    const disabled = this.hasAttribute('disabled');
    const fullWidth = this.hasAttribute('full-width');
    const ariaLabel = this.getAttribute('aria-label') || 'Options';
    const activeIndex = Math.max(
      0,
      options.findIndex((option) => String(option.value) === current)
    );

    const thumb =
      variant === 'pill' && options.length
        ? `<span data-segment-thumb aria-hidden="true"
            class="absolute inset-y-0.5 rounded-full bg-white shadow-sm transition-[left,width] duration-200 dark:bg-zinc-950"
            style="left:calc(${(activeIndex / options.length) * 100}% + 2px);width:calc(${
              100 / options.length
            }% - 4px)"></span>`
        : '';

    const trackClass =
      variant === 'underline'
        ? 'inline-flex items-stretch border-b border-zinc-200 dark:border-zinc-700'
        : `relative inline-flex rounded-full bg-zinc-100 p-0.5 dark:bg-zinc-800${fullWidth ? ' flex w-full' : ''}`;

    this.innerHTML = `<div data-segmented-control="${variant}" role="radiogroup" aria-label="${escapeAttribute(
      ariaLabel
    )}" class="${trackClass}">${thumb}${options
      .map((option) => this._optionHtml(option, current, variant, size, disabled))
      .join('')}</div>`;

    this.querySelectorAll('[data-segment]').forEach((button) => {
      button.addEventListener('click', () => {
        if (disabled) return;
        const next = button.getAttribute('data-segment');
        if (next === this.value) return;
        this.value = next;
        this.dispatchEvent(new CustomEvent('change', { detail: { value: next } }));
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('segmented-control')) {
  customElements.define('segmented-control', SegmentedControlElement);
}
export default SegmentedControlElement;
