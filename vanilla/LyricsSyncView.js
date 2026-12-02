/**
 * LyricsSyncView - Vanilla Web Component
 * Usage: <lyrics-sync-view title="Neon after rain" artist="Mira Sol" lines='[{"time":0,"text":"..."}]'></lyrics-sync-view>
 * Attributes: title, artist, lines (JSON), cover, active-index, time, duration, surface-class
 * Events: seek {time, index}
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

const mmss = (seconds) => {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

export class LyricsSyncViewElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'artist', 'lines', 'cover', 'active-index', 'time', 'duration', 'surface-class'];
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

  get lines() {
    const list = parseJson(this.getAttribute('lines'), []);
    return Array.isArray(list) ? list.filter((line) => line && typeof line.time === 'number' && line.text) : [];
  }

  render() {
    const lines = this.lines;
    if (!lines.length) {
      this._applyHostClass('block');
      this.innerHTML = '';
      return;
    }

    this._applyHostClass('block w-full');
    const title = this.getAttribute('title') || '';
    const artist = this.getAttribute('artist') || '';
    const cover = this.getAttribute('cover');
    const givenActive = numberAttr(this, 'active-index');
    const time = numberAttr(this, 'time') ?? 0;
    const active =
      givenActive !== undefined
        ? Math.max(0, Math.min(lines.length - 1, Math.round(givenActive)))
        : lines.reduce((last, line, index) => (line.time <= time ? index : last), 0);
    const total =
      numberAttr(this, 'duration') && numberAttr(this, 'duration') > 0
        ? numberAttr(this, 'duration')
        : lines[lines.length - 1].time;
    const elapsed = givenActive !== undefined ? lines[active].time : Math.max(0, Math.min(time, total || time));
    const progress = total > 0 ? Math.max(0, Math.min(100, (elapsed / total) * 100)) : 0;

    const coverHtml = cover
      ? `<img src="${escapeAttribute(cover)}" alt="${escapeAttribute(title)} cover" class="h-full w-full object-cover" loading="lazy" />`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" class="absolute inset-0 m-auto h-16 w-16 text-white/70"><path d="M9 18V6l10-2v12" stroke-linecap="round" stroke-linejoin="round" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></svg>`;

    const linesHtml = lines
      .map((line, index) => {
        const isActive = index === active;
        const past = index < active;
        return `<li><button type="button" data-lyrics-line="${index}"${
          isActive ? ' data-lyrics-active="true" aria-current="true"' : ''
        } class="flex w-full items-baseline gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${
          isActive
            ? 'bg-white/10 text-white'
            : past
              ? 'text-white/45 hover:bg-white/5'
              : 'text-white/30 hover:bg-white/5 hover:text-white/60'
        }">
          <span class="w-8 shrink-0 text-[9px] tabular-nums ${isActive ? 'text-white/60' : 'text-white/25'}">${mmss(
            line.time
          )}</span>
          <span class="min-w-0 text-[13px] leading-6 ${isActive ? 'font-semibold' : 'font-normal'}">${escapeAttribute(
            line.text
          )}</span>
          ${
            isActive
              ? '<svg class="ml-auto shrink-0 text-white/60" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>'
              : ''
          }
        </button></li>`;
      })
      .join('');

    this.innerHTML = `<div class="grid gap-5 rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950 p-5 text-white sm:grid-cols-[190px_minmax(0,1fr)]">
      <div class="min-w-0">
        <div data-lyrics-cover class="relative aspect-square w-full overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400 shadow-lg">${coverHtml}</div>
        <div class="mt-3">
          <p data-lyrics-title class="truncate text-sm font-semibold">${escapeAttribute(title)}</p>
          <p data-lyrics-artist class="truncate text-[11px] text-white/60">${escapeAttribute(artist)}</p>
        </div>
        <div class="mt-3 flex items-center justify-between text-[10px] tabular-nums text-white/50">
          <span data-lyrics-elapsed>${mmss(elapsed)}</span><span data-lyrics-duration>${mmss(total)}</span>
        </div>
        <div aria-hidden="true" class="mt-1 h-1 overflow-hidden rounded-full bg-white/15"><span data-lyrics-progress class="block h-full rounded-full bg-white/80" style="width:${progress}%"></span></div>
      </div>
      <div class="relative min-w-0"><ol data-lyrics-lines class="max-h-[300px] space-y-1 overflow-y-auto pr-1">${linesHtml}</ol></div>
    </div>`;

    this.querySelectorAll('[data-lyrics-line]').forEach((button) => {
      button.addEventListener('click', () => {
        const index = Number(button.getAttribute('data-lyrics-line'));
        this.dispatchEvent(new CustomEvent('seek', { detail: { time: lines[index].time, index } }));
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('lyrics-sync-view')) {
  customElements.define('lyrics-sync-view', LyricsSyncViewElement);
}
export default LyricsSyncViewElement;
