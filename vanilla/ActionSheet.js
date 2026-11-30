/**
 * ActionSheet - Vanilla Web Component
 * Usage: <action-sheet open title="Snap actions" meta="5 October 2026"></action-sheet>
 * Attributes: open, meta, title, description, actions (JSON array), footer (JSON array), cancel-text
 * Events: action (detail: { id }), cancel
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

const parseList = (raw) => {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export class ActionSheetElement extends HTMLElement {
  static get observedAttributes() {
    return ['open', 'meta', 'title', 'description', 'actions', 'footer', 'cancel-text'];
  }

  constructor() {
    super();
    this._onKeyDown = this._onKeyDown.bind(this);
  }

  get isOpen() {
    return this.hasAttribute('open');
  }

  set isOpen(value) {
    if (value) this.setAttribute('open', '');
    else this.removeAttribute('open');
  }

  get actions() {
    return parseList(this.getAttribute('actions'));
  }

  set actions(list) {
    this.setAttribute('actions', JSON.stringify(list || []));
  }

  get footer() {
    return parseList(this.getAttribute('footer'));
  }

  set footer(list) {
    this.setAttribute('footer', JSON.stringify(list || []));
  }

  connectedCallback() {
    this.render();
  }

  disconnectedCallback() {
    document.removeEventListener('keydown', this._onKeyDown);
  }

  attributeChangedCallback() {
    this.render();
  }

  _onKeyDown(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.dispatchEvent(new CustomEvent('cancel'));
    }
  }

  _applyHostClass(hostClass) {
    const prev = this._appliedLayout || '';
    let user = this.className || '';
    if (prev && user.startsWith(prev)) user = user.slice(prev.length).trim();
    this._appliedLayout = hostClass;
    const next = `${hostClass}${user ? ` ${user}` : ''}`;
    if (this.className !== next) this.className = next;
  }

  render() {
    this._applyHostClass('block');

    if (!this.isOpen) {
      this.innerHTML = '';
      document.removeEventListener('keydown', this._onKeyDown);
      return;
    }

    const meta = this.getAttribute('meta') || '';
    const title = this.getAttribute('title') || '';
    const description = this.getAttribute('description') || '';
    const cancelText = this.getAttribute('cancel-text') || 'Cancel';
    const actions = this.actions;
    const footer = this.footer;

    document.removeEventListener('keydown', this._onKeyDown);
    document.addEventListener('keydown', this._onKeyDown);

    this.innerHTML = `
      <div data-action-sheet class="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="${escapeAttribute(title || 'Actions')}">
        <div class="action-sheet-panel w-full max-w-md rounded-t-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-900">
          <span data-sheet-handle aria-hidden="true" class="mx-auto mt-2 block h-1 w-9 rounded-full bg-zinc-300 dark:bg-zinc-600"></span>

          ${
            meta || title || description
              ? `<div class="border-b border-zinc-100 px-4 pb-3 pt-2 dark:border-zinc-800">
            ${meta ? `<p data-sheet-meta class="text-[11px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(meta)}</p>` : ''}
            ${title ? `<h2 class="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">${escapeAttribute(title)}</h2>` : ''}
            ${description ? `<p class="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">${escapeAttribute(description)}</p>` : ''}
          </div>`
              : ''
          }

          ${
            actions.length
              ? `<div data-sheet-actions>${actions
                  .map((action, index) => {
                    const danger = action.tone === 'danger';
                    return `<button type="button" data-action-sheet-action="${escapeAttribute(action.id)}" data-sheet-tone="${danger ? 'danger' : 'default'}" ${action.disabled ? 'disabled' : ''}
                      class="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
                        index > 0 ? 'border-t border-zinc-100 dark:border-zinc-800' : ''
                      } ${
                        danger
                          ? 'text-rose-500 hover:bg-rose-50/70 dark:text-rose-400 dark:hover:bg-rose-950/30'
                          : 'text-zinc-800 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/60'
                      } ${action.disabled ? 'cursor-not-allowed opacity-40' : ''}">
                      <span class="min-w-0">
                        <span class="block font-medium">${escapeAttribute(action.label)}</span>
                        ${action.hint ? `<span class="mt-0.5 block text-[11px] font-normal text-zinc-400 dark:text-zinc-500">${escapeAttribute(action.hint)}</span>` : ''}
                      </span>
                      ${action.icon ? `<span class="${danger ? 'text-rose-500 dark:text-rose-400' : 'text-zinc-400 dark:text-zinc-500'}">${uiIcon(action.icon, { size: 17 })}</span>` : ''}
                    </button>`;
                  })
                  .join('')}</div>`
              : ''
          }

          ${
            footer.length
              ? `<div data-sheet-footer class="flex items-center gap-2 border-t border-zinc-100 px-4 py-3 dark:border-zinc-800">${footer
                  .map((item) => {
                    const primary = item.variant === 'primary';
                    return `<button type="button" data-action-sheet-footer-action="${escapeAttribute(item.id)}"
                      class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-900 ${
                        primary
                          ? 'bg-indigo-600 text-white hover:bg-indigo-500 focus-visible:ring-indigo-500'
                          : 'border border-zinc-200 text-zinc-700 hover:bg-zinc-50 focus-visible:ring-indigo-500 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                      }">${item.icon ? uiIcon(item.icon, { size: 14 }) : ''}${escapeAttribute(item.label)}</button>`;
                  })
                  .join('')}</div>`
              : ''
          }

          <div class="border-t border-zinc-100 p-2 dark:border-zinc-800">
            <button type="button" data-action-sheet-cancel class="w-full rounded-xl px-4 py-2.5 text-[13px] font-semibold text-zinc-500 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-zinc-800/60">${escapeAttribute(cancelText)}</button>
          </div>
        </div>
      </div>`;

    const close = () => this.dispatchEvent(new CustomEvent('cancel'));

    this.querySelector('[data-action-sheet]').addEventListener('click', (event) => {
      if (event.target === event.currentTarget) close();
    });

    this.querySelectorAll('[data-action-sheet-action]').forEach((button) => {
      button.addEventListener('click', () => {
        if (button.hasAttribute('disabled')) return;
        this.dispatchEvent(
          new CustomEvent('action', { detail: { id: button.getAttribute('data-action-sheet-action') } })
        );
      });
    });

    this.querySelectorAll('[data-action-sheet-footer-action]').forEach((button) => {
      button.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('action', { detail: { id: button.getAttribute('data-action-sheet-footer-action') } })
        );
      });
    });

    this.querySelector('[data-action-sheet-cancel]').addEventListener('click', close);
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('action-sheet')) {
  customElements.define('action-sheet', ActionSheetElement);
}
export default ActionSheetElement;
