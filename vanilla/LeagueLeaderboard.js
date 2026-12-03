/**
 * LeagueLeaderboard - Vanilla Web Component
 * Usage: <league-leaderboard rows='[{"id":"1","name":"Ava","points":338}]'></league-leaderboard>
 * Attributes: title, rows (JSON), promotion-count, demotion-count, qualifier-text, surface-class
 * Events: select {row}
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
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const numberAttr = (el, name) => {
  const raw = el.getAttribute(name);
  if (raw === null || raw === '') return undefined;
  const num = Number(raw);
  return Number.isFinite(num) ? num : undefined;
};

const MEDALS = ['text-amber-500', 'text-zinc-400', 'text-amber-700'];

const initialOf = (name) => (String(name).trim().charAt(0) || '?').toUpperCase();

export class LeagueLeaderboardElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'rows', 'promotion-count', 'demotion-count', 'qualifier-text', 'surface-class'];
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

  get rows() {
    const list = parseJson(this.getAttribute('rows'), []);
    return Array.isArray(list) ? list.filter((row) => row && row.id && row.name) : [];
  }

  get promotionCount() {
    return numberAttr(this, 'promotion-count') ?? 0;
  }

  get demotionCount() {
    return numberAttr(this, 'demotion-count') ?? 0;
  }

  render() {
    this._applyHostClass('block w-full');
    const rows = this.rows;
    const title = this.getAttribute('title') || 'League';
    const qualifier = this.getAttribute('qualifier-text') || '';
    const promote = this.promotionCount;
    const demote = this.demotionCount;
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';

    const itemsHtml = rows
      .map((row, index) => {
        const isYou = Boolean(row.you);
        const zone = promote > 0 && index < promote ? 'promote' : demote > 0 && index >= rows.length - demote ? 'demote' : '';
        return `<li data-league-row="${escapeAttribute(row.id)}"${
          isYou ? ' data-league-you' : ''
        } class="flex items-center gap-2.5 rounded-xl py-1.5 pl-1 pr-2 ${
          isYou ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : ''
        }">
          <span aria-hidden="true" class="w-6 shrink-0 text-center text-[13px] font-bold tabular-nums ${
            index < 3 ? MEDALS[index] : 'text-zinc-400 dark:text-zinc-500'
          }">${index + 1}</span>
          ${
            row.avatar
              ? `<img src="${escapeAttribute(row.avatar)}" alt="" class="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-zinc-700" />`
              : `<span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[11px] font-semibold text-zinc-500 dark:bg-zinc-800 dark:text-zinc-300">${escapeAttribute(
                  initialOf(row.name)
                )}</span>`
          }
          <button type="button" data-league-name class="min-w-0 flex-1 truncate text-left text-[12px] font-medium ${
            isYou ? 'font-semibold text-emerald-700 dark:text-emerald-300' : 'text-zinc-700 dark:text-zinc-200'
          }">${escapeAttribute(row.name)}${
            isYou ? ' <span class="ml-1 text-[9px] font-semibold text-emerald-500">You</span>' : ''
          }</button>
          <span data-league-points class="shrink-0 text-[11px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">${Number(
            row.points || 0
          ).toLocaleString('en-US')} XP</span>
          ${
            zone === 'promote'
              ? '<span data-league-zone="promote" class="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">↑ Promote</span>'
              : zone === 'demote'
                ? '<span data-league-zone="demote" class="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-rose-50 px-1.5 py-0.5 text-[9px] font-semibold text-rose-500 dark:bg-rose-950/60 dark:text-rose-400">↓ Demo</span>'
                : ''
          }
        </li>`;
      })
      .join('');

    this.innerHTML = `<div data-league-leaderboard class="rounded-2xl border border-zinc-200 ${surface} p-4 dark:border-zinc-800">
      <div class="flex items-center justify-between">
        <h3 data-league-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
          title
        )}</h3>
        <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z" stroke-linejoin="round" /></svg>Weekly</span>
      </div>
      ${
        qualifier
          ? `<p data-league-qualifier class="mt-2 rounded-xl bg-zinc-50 px-3 py-2 text-[11px] leading-4 text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">${escapeAttribute(
              qualifier
            )}</p>`
          : ''
      }
      <ol data-league-rows class="mt-3">${itemsHtml}</ol>
      ${
        promote > 0 || demote > 0
          ? `<p data-league-legend class="mt-2 border-t border-zinc-100 pt-2 text-[10px] leading-4 text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">${
              promote > 0 ? `<span class="text-emerald-500">↑ top ${promote}</span>` : ''
            }${promote > 0 && demote > 0 ? ' · ' : ''}${
              demote > 0 ? `<span class="text-rose-400">↓ bottom ${demote}</span>` : ''
            } move after the weekly reset.</p>`
          : ''
      }
    </div>`;

    this.querySelectorAll('[data-league-name]').forEach((button) => {
      button.addEventListener('click', () => {
        const rowEl = button.closest('[data-league-row]');
        const id = rowEl ? rowEl.getAttribute('data-league-row') : '';
        const row = rows.find((item) => String(item.id) === id);
        if (row) this.dispatchEvent(new CustomEvent('select', { detail: { row }, bubbles: true }));
      });
    });
  }
}

if (!customElements.get('league-leaderboard')) {
  customElements.define('league-leaderboard', LeagueLeaderboardElement);
}