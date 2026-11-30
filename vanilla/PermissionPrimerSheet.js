/**
 * PermissionPrimerSheet - Vanilla Web Component
 * Usage: <permission-primer-sheet permission="Location" benefits='["Find stores near you"]' open></permission-primer-sheet>
 * Attributes: open, permission, title, description, benefits (JSON), icon, hero (emoji), tone, variant, allow-label, dismiss-label, ask-again, checked, footnote
 * Events: allow {dontAskAgain} / dismiss {dontAskAgain} / dont-ask-again-change {checked}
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

const TONES = {
  indigo: {
    disc: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
    solid: 'bg-indigo-600 hover:bg-indigo-500 focus-visible:ring-indigo-400',
  },
  emerald: {
    disc: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
    solid: 'bg-emerald-600 hover:bg-emerald-500 focus-visible:ring-emerald-400',
  },
  amber: {
    disc: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
    solid: 'bg-amber-500 hover:bg-amber-400 focus-visible:ring-amber-300',
  },
  rose: {
    disc: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300',
    solid: 'bg-rose-600 hover:bg-rose-500 focus-visible:ring-rose-400',
  },
};

const parseJson = (raw, fallback) => {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

export class PermissionPrimerSheetElement extends HTMLElement {
  static get observedAttributes() {
    return ['open', 'permission', 'title', 'description', 'benefits', 'icon', 'hero', 'tone', 'variant', 'allow-label', 'dismiss-label', 'ask-again', 'footnote'];
  }

  constructor() {
    super();
    this._onKey = (event) => {
      if (!this.open || event.key !== 'Escape') return;
      event.preventDefault();
      this._emit('dismiss');
    };
  }

  get open() {
    return this.hasAttribute('open');
  }

  set open(next) {
    if (next) this.setAttribute('open', '');
    else this.removeAttribute('open');
  }

  get checked() {
    return this._remember ?? this.hasAttribute('checked');
  }

  set checked(next) {
    this._remember = Boolean(next);
    this.toggleAttribute('checked', Boolean(next));
  }

  connectedCallback() {
    if (typeof document !== 'undefined') document.addEventListener('keydown', this._onKey);
    this.render();
  }

  disconnectedCallback() {
    if (typeof document !== 'undefined') document.removeEventListener('keydown', this._onKey);
  }

  attributeChangedCallback() {
    this.render();
  }

  _applyHostClass(hostClass) {
    const prev = this._appliedLayout || '';
    let user = this.className || '';
    if (prev && user.startsWith(prev)) user = user.slice(prev.length).trim();
    this._appliedLayout = hostClass;
    const next = hostClass ? `${hostClass}${user ? ` ${user}` : ''}` : user;
    if (this.className !== next) this.className = next;
  }

  _emit(type) {
    this.dispatchEvent(new CustomEvent(type, { detail: { dontAskAgain: this.checked } }));
  }

  _toggle(checked) {
    // The native checkbox already reflects the new state; only sync the
    // attribute so re-renders (and consumers reading `checked`) stay honest.
    if (this.checked !== checked) this.checked = checked;
    this.dispatchEvent(new CustomEvent('dont-ask-again-change', { detail: { checked } }));
  }

  render() {
    if (!this.open) {
      this.innerHTML = '';
      this._applyHostClass('');
      return;
    }
    this._applyHostClass('block');

    const permission = this.getAttribute('permission') || 'Notifications';
    const title = this.getAttribute('title') || `Allow ${permission}?`;
    const description =
      this.getAttribute('description') ||
      `We only use ${permission.toLowerCase()} while you are using the app, and never share it with third parties.`;
    const benefits = parseJson(this.getAttribute('benefits'), []);
    const hero = this.getAttribute('hero');
    const icon = this.getAttribute('icon') || 'bell';
    const variant = this.getAttribute('variant') === 'centered' ? 'centered' : 'sheet';
    const allowLabel = this.getAttribute('allow-label') || 'Allow';
    const dismissLabel = this.getAttribute('dismiss-label') || 'Not now';
    const showAskAgain = this.hasAttribute('ask-again');
    const footnote = this.getAttribute('footnote') ?? 'You can change this any time in Settings.';
    const palette = TONES[this.getAttribute('tone')] || TONES.indigo;

    const heroInner = hero
      ? `<span aria-hidden="true">${escapeAttribute(hero)}</span>`
      : uiIcon(icon, { size: 30 });

    const benefitHtml = benefits.length
      ? `<ul data-primer-benefits class="mx-auto mt-4 space-y-2 text-left">${benefits
          .map(
            (benefit) => `<li class="flex items-start gap-2 text-[13px] leading-5 text-zinc-600 dark:text-zinc-300">
              <span class="mt-0.5 shrink-0 text-emerald-500">${uiIcon('check-circle', { size: 16 })}</span>
              <span>${escapeAttribute(benefit)}</span>
            </li>`
          )
          .join('')}</ul>`
      : '';

    const askAgainHtml = showAskAgain
      ? `<label data-primer-checkbox-row class="mt-4 flex cursor-pointer items-center justify-center gap-2 text-[12px] text-zinc-500 dark:text-zinc-400">
          <input type="checkbox" data-primer-checkbox ${this.checked ? 'checked' : ''}
            class="h-4 w-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 dark:border-zinc-600 dark:bg-zinc-800" />
          Don&rsquo;t ask again
        </label>`
      : '';

    this.innerHTML = `<div data-primer-sheet data-primer-variant="${variant}" data-primer-permission="${escapeAttribute(permission)}"
        class="fixed inset-0 z-50 flex ${
          variant === 'centered' ? 'items-center justify-center p-4' : 'items-end justify-center sm:items-center sm:p-4'
        }">
      <button type="button" aria-label="Dismiss" data-primer-scrim class="absolute inset-0 bg-zinc-950/40 backdrop-blur-[2px]"></button>
      <div role="dialog" aria-modal="true" aria-labelledby="primer-title"
        class="relative w-full max-w-sm bg-white text-center shadow-xl dark:bg-zinc-900 ${
          variant === 'centered' ? 'rounded-2xl p-6' : 'rounded-t-3xl p-6 sm:rounded-3xl'
        }">
        ${
          variant === 'sheet'
            ? '<span aria-hidden="true" class="mx-auto mb-4 block h-1 w-9 rounded-full bg-zinc-200 dark:bg-zinc-700"></span>'
            : ''
        }
        <div data-primer-hero class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-3xl ${palette.disc}">${heroInner}</div>
        <h3 id="primer-title" data-primer-title class="text-base font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(title)}</h3>
        <p data-primer-description class="mx-auto mt-1.5 max-w-[19rem] text-[13px] leading-5 text-zinc-500 dark:text-zinc-400">${escapeAttribute(description)}</p>
        ${benefitHtml}
        ${askAgainHtml}
        <div class="mt-5 space-y-2">
          <button type="button" data-primer-allow
            class="w-full rounded-full px-4 py-3 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${palette.solid}">${escapeAttribute(allowLabel)}</button>
          <button type="button" data-primer-dismiss
            class="w-full rounded-full border border-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">${escapeAttribute(dismissLabel)}</button>
        </div>
        ${
          footnote
            ? `<p data-primer-footnote class="mt-3 text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">${escapeAttribute(footnote)}</p>`
            : ''
        }
      </div>
    </div>`;

    this.querySelector('[data-primer-scrim]')?.addEventListener('click', () => this._emit('dismiss'));
    this.querySelector('[data-primer-allow]')?.addEventListener('click', () => this._emit('allow'));
    this.querySelector('[data-primer-dismiss]')?.addEventListener('click', () => this._emit('dismiss'));
    this.querySelector('[data-primer-checkbox]')?.addEventListener('change', (event) => {
      this._toggle(Boolean(event.target.checked));
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('permission-primer-sheet')) {
  customElements.define('permission-primer-sheet', PermissionPrimerSheetElement);
}
export default PermissionPrimerSheetElement;
