/**
 * InsightReviewQueue - Vanilla Web Component
 * AI suggestion review queue: sources rail with paused badges, rows of
 * source → AI insight paired cards with a four-action stack, credit usage,
 * acted rows collapse to a routed state line.
 *
 * Usage: <insight-review-queue title="Autopilot review"></insight-review-queue>
 * Attributes: title, accept-label, idea-label, insight-label, delete-label,
 *             add-source-label, paused-label
 * Properties: sources [{id, name, paused?}], suggestions [{id, sourceId, sourceName?, rawExcerpt, insight, confidence?}],
 *             creditUsage {used, total}
 * Events: insight-action (detail {id, action}), insight-source-toggle (detail {id}), insight-source-add
 */
const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

export class InsightReviewQueueElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'accept-label', 'idea-label', 'insight-label', 'delete-label', 'add-source-label', 'paused-label'];
  }

  constructor() {
    super();
    this._sources = [];
    this._suggestions = [];
    this._creditUsage = null;
    this._acted = {};
    this._paused = {};
    this._bound = false;
  }

  get sources() {
    return this._sources;
  }

  set sources(value) {
    this._sources = Array.isArray(value) ? value : [];
    this.render();
  }

  get suggestions() {
    return this._suggestions;
  }

  set suggestions(value) {
    this._suggestions = Array.isArray(value) ? value : [];
    this.render();
  }

  get creditUsage() {
    return this._creditUsage;
  }

  set creditUsage(value) {
    this._creditUsage = value && typeof value === 'object' ? value : null;
    this.render();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    this.render();
  }

  connectedCallback() {
    this.render();
    if (!this._bound) {
      this._bound = true;
      this.addEventListener('click', (event) => {
        const source = event.target.closest('[data-insight-review-source]');
        if (source) {
          const id = source.getAttribute('data-insight-review-source');
          this._paused[id] = !this._paused[id];
          this.render();
          this.dispatchEvent(new CustomEvent('insight-source-toggle', { detail: { id } }));
          return;
        }
        if (event.target.closest('[data-insight-review-source-add]')) {
          this.dispatchEvent(new CustomEvent('insight-source-add'));
          return;
        }
        const act = event.target.closest('[data-insight-review-act]');
        if (act) {
          const id = act.getAttribute('data-insight-review-act');
          const action = act.getAttribute('data-insight-review-action');
          this._acted[id] = action;
          this.render();
          this.dispatchEvent(new CustomEvent('insight-action', { detail: { id, action } }));
        }
      });
    }
  }

  render() {
    const title = this.getAttribute('title') || 'Autopilot review';
    const acceptLabel = this.getAttribute('accept-label') || 'Looks good';
    const ideaLabel = this.getAttribute('idea-label') || 'Make idea';
    const insightLabel = this.getAttribute('insight-label') || 'Move insight';
    const deleteLabel = this.getAttribute('delete-label') || 'Delete';
    const addSourceLabel = this.getAttribute('add-source-label') || 'Add source';
    const pausedLabel = this.getAttribute('paused-label') || 'Paused';

    const credit = this._creditUsage
      ? `<span data-insight-review-credit class="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">Credit usage ${escapeAttribute(this._creditUsage.used)}/${escapeAttribute(this._creditUsage.total)}</span>`
      : '';

    const sourceNameOf = (suggestion) => {
      if (suggestion.sourceName) return suggestion.sourceName;
      const source = this._sources.find((s) => s.id === suggestion.sourceId);
      return source ? source.name : 'Source';
    };

    const ROUTED_LABEL = {
      accept: 'Accepted',
      idea: 'Routed to ideas',
      insight: 'Moved to insights',
      delete: 'Deleted',
    };

    const secondaryBtn = 'rounded-full border border-zinc-200 bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800';

    const sourceRail = this._sources
      .map((source) => {
        const isPaused = this._paused[source.id] ?? !!source.paused;
        const badge = isPaused
          ? `<span class="ml-1 shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">${escapeAttribute(pausedLabel)}</span>`
          : `<span class="ml-1 shrink-0 rounded-full bg-zinc-100 px-1.5 py-0.5 text-[9px] text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">Active</span>`;
        return `<button type="button" data-insight-review-source="${escapeAttribute(source.id)}" class="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-xs text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800">
          <span class="truncate">${escapeAttribute(source.name)}</span>${badge}
        </button>`;
      })
      .join('');

    const rows = this._suggestions
      .filter((s) => !this._acted[s.id])
      .map((suggestion) => {
        const confidence = typeof suggestion.confidence === 'number' ? ` · ${escapeAttribute(suggestion.confidence)}%` : '';
        return `<div data-insight-review-row="${escapeAttribute(suggestion.id)}" class="rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
          <div class="flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <div class="flex-1 rounded-md bg-zinc-50 px-2.5 py-2 dark:bg-zinc-800/70">
              <p class="text-[10px] font-medium uppercase tracking-wide text-zinc-400 dark:text-zinc-500">${escapeAttribute(sourceNameOf(suggestion))}</p>
              <p data-insight-review-raw class="mt-1 text-xs text-zinc-600 dark:text-zinc-300">${escapeAttribute(suggestion.rawExcerpt)}</p>
            </div>
            <span aria-hidden="true" class="hidden self-center text-zinc-400 sm:block">→</span>
            <div class="flex-1 rounded-md border border-violet-200 bg-violet-50/60 px-2.5 py-2 dark:border-violet-900/60 dark:bg-violet-950/30">
              <p class="text-[10px] font-medium uppercase tracking-wide text-violet-500 dark:text-violet-300">AI insight${confidence}</p>
              <p data-insight-review-insight class="mt-1 text-xs text-zinc-700 dark:text-zinc-200">${escapeAttribute(suggestion.insight)}</p>
            </div>
          </div>
          <div class="mt-2 flex flex-wrap items-center gap-1.5">
            <button type="button" data-insight-review-act="${escapeAttribute(suggestion.id)}" data-insight-review-action="accept" class="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500">✓ ${escapeAttribute(acceptLabel)}</button>
            <button type="button" data-insight-review-act="${escapeAttribute(suggestion.id)}" data-insight-review-action="idea" class="${secondaryBtn}">${escapeAttribute(ideaLabel)}</button>
            <button type="button" data-insight-review-act="${escapeAttribute(suggestion.id)}" data-insight-review-action="insight" class="${secondaryBtn}">${escapeAttribute(insightLabel)}</button>
            <button type="button" data-insight-review-act="${escapeAttribute(suggestion.id)}" data-insight-review-action="delete" class="rounded-full px-3 py-1 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">${escapeAttribute(deleteLabel)}</button>
          </div>
        </div>`;
      })
      .join('');

    const doneRows = this._suggestions
      .filter((s) => this._acted[s.id] && this._acted[s.id] !== 'delete')
      .map((suggestion) => `<div data-insight-review-done="${escapeAttribute(suggestion.id)}" class="flex items-center justify-between rounded-lg border border-zinc-100 bg-zinc-50/60 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-800/40">
          <span class="truncate text-xs text-zinc-500 dark:text-zinc-400">${escapeAttribute(suggestion.insight)}</span>
          <span data-insight-review-state="${escapeAttribute(suggestion.id)}" class="ml-2 shrink-0 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">${escapeAttribute(ROUTED_LABEL[this._acted[suggestion.id]] || '')}</span>
        </div>`)
      .join('');

    const listBody = rows
      ? rows + doneRows
      : doneRows + `<p data-insight-review-empty class="py-4 text-center text-xs text-zinc-400 dark:text-zinc-500">All caught up — nothing left to review.</p>`;

    this.innerHTML = `
      <div data-insight-review-queue class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div class="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <span data-insight-review-title class="text-sm font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(title)}</span>
          ${credit}
        </div>
        <div class="grid gap-3 p-4 md:grid-cols-[150px_1fr]">
          <div data-insight-review-sources class="space-y-1.5 border-zinc-200 md:border-r md:pr-3 dark:border-zinc-800">
            ${sourceRail}
            <button type="button" data-insight-review-source-add class="w-full rounded-md border border-dashed border-zinc-300 px-2 py-1.5 text-left text-xs text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800">+ ${escapeAttribute(addSourceLabel)}</button>
          </div>
          <div data-insight-review-list class="space-y-3">${listBody}</div>
        </div>
      </div>`;
  }
}

export default InsightReviewQueueElement;

if (!customElements.get('insight-review-queue')) {
  customElements.define('insight-review-queue', InsightReviewQueueElement);
}
