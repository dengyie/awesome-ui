/**
 * NowPlayingBar - Vanilla Web Component
 * Usage: <now-playing-bar title="Neon after rain" artist="Mira Sol" position="42" duration="222" playing></now-playing-bar>
 * Attributes: title, artist, artwork, playing, position, duration, liked, queue-count, surface-class
 * Events: toggle-play, prev, next, seek {ratio}, like, queue
 */
const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

const numberAttr = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  const num = raw === null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(num) ? num : fallback;
};

const mmss = (seconds) => {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const actionButton = (action, label, path, extra = '') =>
  `<button type="button" data-now-playing-action="${action}" aria-label="${label}" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 ${extra}">
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-4 w-4"><path d="${path}" /></svg>
  </button>`;

export class NowPlayingBarElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'artist', 'artwork', 'playing', 'position', 'duration', 'liked', 'queue-count', 'surface-class'];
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

  render() {
    this._applyHostClass('block w-full');
    const title = this.getAttribute('title') || '';
    const artist = this.getAttribute('artist') || '';
    const artwork = this.getAttribute('artwork');
    const playing = this.hasAttribute('playing');
    const liked = this.hasAttribute('liked');
    const duration = Math.max(0, numberAttr(this, 'duration', 0));
    const position = Math.max(0, numberAttr(this, 'position', 0));
    const current = duration > 0 ? Math.min(position, duration) : position;
    const ratio = duration > 0 ? Math.max(0, Math.min(1, current / duration)) : 0;
    const queueCount = numberAttr(this, 'queue-count', 0);
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';

    const artworkHtml = artwork
      ? `<img src="${escapeAttribute(artwork)}" alt="" class="h-full w-full object-cover" loading="lazy" />`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" class="h-6 w-6 text-white/80"><path d="M9 18V6l10-2v12" stroke-linecap="round" stroke-linejoin="round" /><circle cx="6.5" cy="18" r="2.5" /><circle cx="16.5" cy="16" r="2.5" /></svg>`;

    this.innerHTML = `<div class="flex items-center gap-3 rounded-2xl border border-zinc-200 ${surface} p-2.5 shadow-sm dark:border-zinc-800">
      <div data-now-playing-artwork class="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-indigo-500 via-fuchsia-500 to-amber-400">
        ${artworkHtml}
        ${
          playing
            ? '<span aria-hidden="true" class="absolute bottom-1 right-1 flex gap-[2px]"><span class="h-2 w-[2px] animate-pulse rounded-full bg-white/90"></span><span class="h-3 w-[2px] animate-pulse rounded-full bg-white/70"></span><span class="h-1.5 w-[2px] animate-pulse rounded-full bg-white/50"></span></span>'
            : ''
        }
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2">
          <p data-now-playing-title class="truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(
            title
          )}</p>
          <button type="button" data-now-playing-like aria-label="${
            liked ? 'Remove from favourites' : 'Add to favourites'
          }" aria-pressed="${liked}" class="shrink-0 rounded-full p-1 transition-colors ${
            liked ? 'text-rose-500' : 'text-zinc-300 hover:text-zinc-500 dark:text-zinc-600 dark:hover:text-zinc-400'
          }">
            <svg viewBox="0 0 24 24" fill="${liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" aria-hidden="true" class="h-3.5 w-3.5"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z" stroke-linejoin="round" /></svg>
          </button>
        </div>
        <p data-now-playing-artist class="truncate text-[10px] text-zinc-500 dark:text-zinc-400">${escapeAttribute(artist)}</p>
        <div class="mt-1 flex items-center gap-2">
          <span data-now-playing-elapsed class="w-7 shrink-0 text-right text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">${mmss(
            current
          )}</span>
          <div data-now-playing-track role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="${Math.round(
            duration
          )}" aria-valuenow="${Math.round(
            current
          )}" tabindex="0" class="group relative flex-1 cursor-pointer py-1.5">
            <span aria-hidden="true" class="block h-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><span data-now-playing-progress class="block h-full rounded-full bg-zinc-900 dark:bg-zinc-100" style="width:${
              ratio * 100
            }%"></span></span>
            <span aria-hidden="true" class="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-900 opacity-0 transition-opacity group-hover:opacity-100 dark:bg-zinc-100" style="left:${
              ratio * 100
            }%"></span>
          </div>
          <span data-now-playing-duration class="w-7 shrink-0 text-[9px] tabular-nums text-zinc-400 dark:text-zinc-500">${mmss(
            duration
          )}</span>
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-0.5">
        ${actionButton('previous', 'Previous', 'M19 20 9 12l10-8v16ZM5 4v16')}
        <button type="button" data-now-playing-action="${
          playing ? 'pause' : 'play'
        }" aria-label="${playing ? 'Pause' : 'Play'}" class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition-transform hover:scale-105 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-5 w-5"><path d="${
            playing ? 'M8 5h3v14H8zM13 5h3v14h-3z' : 'M8 5v14l11-7z'
          }" /></svg>
        </button>
        ${actionButton('next', 'Next', 'M5 4l10 8-10 8V4Zm14 0v16')}
        <button type="button" data-now-playing-queue aria-label="Open play queue" class="relative ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-600 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true" class="h-4 w-4"><path d="M4 6h16M4 12h16M4 18h10" stroke-linecap="round" /></svg>
          ${
            queueCount > 0
              ? `<span class="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-indigo-600 px-1 text-[8px] font-semibold text-white">${
                  queueCount > 99 ? '99+' : queueCount
                }</span>`
              : ''
          }
        </button>
      </div>
    </div>`;

    const emit = (type, detail) => this.dispatchEvent(new CustomEvent(type, { detail }));

    this.querySelector('[data-now-playing-action="previous"]')?.addEventListener('click', () => emit('prev'));
    this.querySelector('[data-now-playing-action="play"], [data-now-playing-action="pause"]')?.addEventListener(
      'click',
      () => emit('toggle-play')
    );
    this.querySelector('[data-now-playing-action="next"]')?.addEventListener('click', () => emit('next'));
    this.querySelector('[data-now-playing-like]')?.addEventListener('click', () => emit('like'));
    this.querySelector('[data-now-playing-queue]')?.addEventListener('click', () => emit('queue'));

    const track = this.querySelector('[data-now-playing-track]');
    track?.addEventListener('click', (event) => {
      if (duration <= 0) return;
      const rect = track.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const next = Math.max(0, Math.min(1, (event.clientX - rect.left) / width));
      emit('seek', { ratio: next });
    });
    track?.addEventListener('keydown', (event) => {
      if (duration <= 0) return;
      if (event.key === 'ArrowRight') emit('seek', { ratio: Math.max(0, Math.min(1, ratio + 0.05)) });
      if (event.key === 'ArrowLeft') emit('seek', { ratio: Math.max(0, Math.min(1, ratio - 0.05)) });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('now-playing-bar')) {
  customElements.define('now-playing-bar', NowPlayingBarElement);
}
export default NowPlayingBarElement;
