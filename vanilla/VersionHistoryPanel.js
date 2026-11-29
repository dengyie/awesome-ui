/**
 * VersionHistoryPanel - Vanilla Web Component
 * Document version history panel: version list (avatar/initials + author +
 * time + Current badge) with selectable rows, preview pane for the selected
 * version and a Restore action disabled on the current version.
 *
 * Usage: <version-history-panel title="Version history"></version-history-panel>
 * Attributes: title, restore-label, empty-text, selected-id
 * Properties: versions [{id, author, avatarUrl?, initials?, time, summary?, current?}]
 * Events: version-select (detail {id}), version-restore (detail {id})
 */
const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

export class VersionHistoryPanelElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'restore-label', 'empty-text', 'selected-id'];
  }

  constructor() {
    super();
    this._versions = [];
    this._selected = undefined;
    this._bound = false;
  }

  get versions() {
    return this._versions;
  }

  set versions(value) {
    this._versions = Array.isArray(value) ? value : [];
    const attrSelected = this.getAttribute('selected-id');
    this._selected = attrSelected || this._versions.find((v) => v.current)?.id || (this._versions[0] && this._versions[0].id);
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === 'selected-id') {
      this._selected = newValue || this._selected;
    }
    this.render();
  }

  connectedCallback() {
    this.render();
    if (!this._bound) {
      this._bound = true;
      this.addEventListener('click', (event) => {
        const row = event.target.closest('[data-version-row]');
        if (row) {
          const id = row.getAttribute('data-version-row');
          this._selected = id;
          this.render();
          this.dispatchEvent(new CustomEvent('version-select', { detail: { id } }));
          return;
        }
        const restore = event.target.closest('[data-version-history-restore]');
        if (restore && !restore.disabled) {
          const id = restore.getAttribute('data-version-history-restore');
          this.dispatchEvent(new CustomEvent('version-restore', { detail: { id } }));
        }
      });
    }
  }

  _initialsOf(entry) {
    if (entry.initials) return entry.initials;
    return entry.author
      .split(/\s+/)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }

  render() {
    const title = this.getAttribute('title') || 'Version history';
    const restoreLabel = this.getAttribute('restore-label') || 'Restore version';
    const emptyText = this.getAttribute('empty-text') || 'No versions yet — edits will appear here.';

    const current = this._versions.find((v) => v.id === this._selected);

    const rows = this._versions
      .map((entry) => {
        const isSelected = entry.id === this._selected;
        const avatar = entry.avatarUrl
          ? `<img src="${escapeAttribute(entry.avatarUrl)}" alt="" class="h-6 w-6 shrink-0 rounded-full bg-zinc-100 object-cover dark:bg-zinc-800" />`
          : `<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">${escapeAttribute(this._initialsOf(entry))}</span>`;
        const badge = entry.current
          ? `<span class="shrink-0 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">Current</span>`
          : '';
        const rowCls = isSelected
          ? 'bg-violet-50 text-zinc-900 dark:bg-violet-950/40 dark:text-zinc-50'
          : 'text-zinc-600 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800';
        return `<button type="button" data-version-row="${escapeAttribute(entry.id)}" aria-pressed="${isSelected}" class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left ${rowCls}">
          ${avatar}
          <span class="min-w-0 flex-1">
            <span class="block truncate text-xs font-medium">${escapeAttribute(entry.author)}</span>
            <span class="block truncate text-[10px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(entry.time)}</span>
          </span>
          ${badge}
        </button>`;
      })
      .join('');

    const preview = current
      ? `<p class="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">Preview · ${escapeAttribute(current.author)} · ${escapeAttribute(current.time)}</p>
        <p data-version-history-summary class="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">${escapeAttribute(current.summary ?? 'No summary for this version.')}</p>`
      : `<p class="text-xs text-zinc-400 dark:text-zinc-500">Select a version to preview.</p>`;

    const restoreDisabled = !current || !!current.current;

    const body = this._versions.length
      ? `<div class="grid md:grid-cols-[180px_1fr]">
          <div data-version-history-list class="space-y-1 border-b border-zinc-200 p-2 md:border-b-0 md:border-r dark:border-zinc-800">${rows}</div>
          <div data-version-history-preview class="space-y-2 p-4">
            ${preview}
            <button type="button" data-version-history-restore="${current ? escapeAttribute(current.id) : ''}"${restoreDisabled ? ' disabled' : ''} class="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white enabled:hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40">${escapeAttribute(restoreLabel)}</button>
          </div>
        </div>`
      : `<p data-version-history-empty class="px-4 py-6 text-center text-xs text-zinc-400 dark:text-zinc-500">${escapeAttribute(emptyText)}</p>`;

    this.innerHTML = `
      <div data-version-history class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <span data-version-history-title class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(title)}</span>
          <span class="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">${this._versions.length}</span>
        </div>
        ${body}
      </div>`;
  }
}

export default VersionHistoryPanelElement;

if (!customElements.get('version-history-panel')) {
  customElements.define('version-history-panel', VersionHistoryPanelElement);
}
