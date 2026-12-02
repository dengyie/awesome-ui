/**
 * HabitStreakGrid - Vanilla Web Component
 * Usage: <habit-streak-grid cells='[{"date":"2026-11-30","level":3}]' streak="12" best="21"></habit-streak-grid>
 * Attributes: cells (JSON), label, streak, best, weekdays (JSON), no-legend, surface-class
 * Events: cell-click {date, level, note}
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

const LEVEL_CLASS = [
  'bg-zinc-100 dark:bg-zinc-800',
  'bg-emerald-200 dark:bg-emerald-950',
  'bg-emerald-300 dark:bg-emerald-800',
  'bg-emerald-500 dark:bg-emerald-600',
  'bg-emerald-700 dark:bg-emerald-400',
];

const levelOf = (cell) => Math.max(0, Math.min(4, Math.round(Number.isFinite(cell.level) ? cell.level : 0)));

export class HabitStreakGridElement extends HTMLElement {
  static get observedAttributes() {
    return ['cells', 'label', 'streak', 'best', 'weekdays', 'no-legend', 'surface-class'];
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

  get cells() {
    const list = parseJson(this.getAttribute('cells'), []);
    return Array.isArray(list) ? list.filter((cell) => cell && cell.date) : [];
  }

  get weekdays() {
    const list = parseJson(this.getAttribute('weekdays'), []);
    return Array.isArray(list) && list.length ? list.map(String) : ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
  }

  render() {
    const cells = this.cells;
    if (!cells.length) {
      this._applyHostClass('block');
      this.innerHTML = '';
      return;
    }

    this._applyHostClass('block w-full');
    const label = this.getAttribute('label') || 'Daily habit';
    const streak = numberAttr(this, 'streak');
    const best = numberAttr(this, 'best');
    const weekdays = this.weekdays;
    const legend = !this.hasAttribute('no-legend');
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';

    const cellsHtml = cells
      .map((cell) => {
        const level = levelOf(cell);
        return `<button type="button" data-habit-cell="${escapeAttribute(cell.date)}" data-habit-level="${level}" title="${escapeAttribute(
          cell.date + (cell.note ? ` · ${cell.note}` : '')
        )}" aria-label="${escapeAttribute(`${cell.date}: level ${level} of 4`)}" class="h-3 w-3 rounded-[3px] ${
          LEVEL_CLASS[level]
        } transition-transform hover:scale-125 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"></button>`;
      })
      .join('');

    this.innerHTML = `<div class="rounded-2xl border border-zinc-200 ${surface} p-4 dark:border-zinc-800">
      <header class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 data-habit-label class="text-[13px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
            label
          )}</h3>
          <p class="text-[10px] text-zinc-400 dark:text-zinc-500">${cells.length} days tracked</p>
        </div>
        ${
          typeof streak === 'number' && streak > 0
            ? `<span data-habit-streak="${streak}" class="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold tabular-nums text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M13 3 4 14h7l-1 7 9-11h-7l1-7Z" stroke-linejoin="round" /></svg>${streak}-day streak</span>`
            : ''
        }
      </header>
      <div class="mt-3 flex gap-1.5">
        <div aria-hidden="true" class="grid shrink-0 gap-[3px] text-[8px] leading-[12px] text-zinc-400 dark:text-zinc-500" style="grid-template-rows:repeat(7,12px)">${weekdays
          .map((day) => `<span class="h-3">${escapeAttribute(day)}</span>`)
          .join('')}</div>
        <div data-habit-cells class="grid gap-[3px]" style="grid-template-rows:repeat(7,12px);grid-auto-flow:column">${cellsHtml}</div>
      </div>
      <footer class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
        ${
          legend
            ? `<span data-habit-legend class="inline-flex items-center gap-1 text-[9px] text-zinc-400 dark:text-zinc-500">Less${LEVEL_CLASS.map(
                (tone) => `<span aria-hidden="true" class="h-2.5 w-2.5 rounded-[2px] ${tone}"></span>`
              ).join('')}More</span>`
            : '<span></span>'
        }
        ${
          typeof best === 'number'
            ? `<span data-habit-best class="text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">Best ${best} days</span>`
            : ''
        }
      </footer>
    </div>`;

    this.querySelectorAll('[data-habit-cell]').forEach((button) => {
      button.addEventListener('click', () => {
        const date = button.getAttribute('data-habit-cell');
        const cell = cells.find((item) => item.date === date) || { date, level: 0 };
        this.dispatchEvent(
          new CustomEvent('cell-click', { detail: { date, level: levelOf(cell), note: cell.note || '' } })
        );
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('habit-streak-grid')) {
  customElements.define('habit-streak-grid', HabitStreakGridElement);
}
export default HabitStreakGridElement;
