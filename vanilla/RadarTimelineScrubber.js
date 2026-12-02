/**
 * RadarTimelineScrubber - Vanilla Web Component
 * Usage: <radar-timeline-scrubber frames='["11:00","11:15","11:30"]' index="1" range="1h"></radar-timeline-scrubber>
 * Attributes: frames (JSON), index, playing, range, ranges (JSON), legend (JSON), surface-class
 * Events: frame-change {index}, toggle-play, range-change {range}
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

const numberAttr = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  const num = raw === null || raw === '' ? NaN : Number(raw);
  return Number.isFinite(num) ? num : fallback;
};

const DEFAULT_LEGEND = [
  { label: 'Extreme', color: '#7c3aed' },
  { label: 'Heavy', color: '#6366f1' },
  { label: 'Moderate', color: '#38bdf8' },
  { label: 'Light', color: '#a7f3d0' },
];

export class RadarTimelineScrubberElement extends HTMLElement {
  static get observedAttributes() {
    return ['frames', 'index', 'playing', 'range', 'ranges', 'legend', 'surface-class'];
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

  get frames() {
    const list = parseJson(this.getAttribute('frames'), []);
    return Array.isArray(list) ? list.filter((frame) => frame !== null && frame !== undefined).map(String) : [];
  }

  get ranges() {
    const list = parseJson(this.getAttribute('ranges'), []);
    return Array.isArray(list) && list.length ? list.map(String) : ['1h', '12h'];
  }

  get legend() {
    const list = parseJson(this.getAttribute('legend'), []);
    return Array.isArray(list) && list.length
      ? list.filter((band) => band && band.label)
      : DEFAULT_LEGEND;
  }

  render() {
    const frames = this.frames;
    if (!frames.length) {
      this._applyHostClass('block');
      this.innerHTML = '';
      return;
    }

    this._applyHostClass('block w-full');
    const active = Math.max(0, Math.min(frames.length - 1, Math.round(numberAttr(this, 'index', 0))));
    const playing = this.hasAttribute('playing');
    const ranges = this.ranges;
    const activeRange = this.getAttribute('range') || ranges[0];
    const legend = this.legend;
    const pct = (active / Math.max(1, frames.length - 1)) * 100;
    const surface = this.getAttribute('surface-class') || 'bg-zinc-900/95';

    this.innerHTML = `<div class="rounded-2xl border border-zinc-700/60 ${surface} p-3.5 text-white shadow-xl backdrop-blur">
      <div class="flex items-center gap-3">
        <button type="button" data-radar-play aria-label="${
          playing ? 'Pause radar playback' : 'Play radar playback'
        }" aria-pressed="${playing}" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-zinc-900 transition-transform hover:scale-105 active:scale-95">
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="h-4 w-4"><path d="${
            playing ? 'M8 5h3v14H8zM13 5h3v14h-3z' : 'M8 5v14l11-7z'
          }" /></svg>
        </button>
        <div class="min-w-0 flex-1">
          <div class="flex items-baseline justify-between gap-2">
            <p data-radar-frame-label class="text-[12px] font-semibold tabular-nums">${escapeAttribute(frames[active])}</p>
            <p class="text-[10px] tabular-nums text-white/45">${active + 1}/${frames.length}</p>
          </div>
          <div data-radar-track role="slider" aria-label="Radar frame" aria-valuemin="0" aria-valuemax="${
            frames.length - 1
          }" aria-valuenow="${active}" tabindex="0" class="relative mt-2 cursor-pointer py-1.5">
            <span aria-hidden="true" class="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-white/20"></span>
            <span aria-hidden="true" class="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-sky-400" style="width:${pct}%"></span>
            <span aria-hidden="true" class="relative flex items-center justify-between">${frames
              .map(
                (frame, tick) =>
                  `<span data-radar-tick="${tick}" class="h-1.5 w-1.5 rounded-full ${
                    tick <= active ? 'bg-sky-300' : 'bg-white/40'
                  }"></span>`
              )
              .join('')}</span>
            <span aria-hidden="true" class="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-zinc-900 bg-white shadow" style="left:${pct}%"></span>
          </div>
        </div>
        <div data-radar-ranges role="group" aria-label="Look-ahead window" class="flex shrink-0 rounded-full bg-white/10 p-0.5">${ranges
          .map((option) => {
            const on = option === activeRange;
            return `<button type="button" data-radar-range="${escapeAttribute(option)}" aria-pressed="${on}" class="rounded-full px-2 py-1 text-[10px] font-semibold transition-colors ${
              on ? 'bg-white text-zinc-900' : 'text-white/60 hover:text-white'
            }">${escapeAttribute(option)}</button>`;
          })
          .join('')}</div>
      </div>
      <div data-radar-legend class="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-2">${legend
        .map(
          (band) =>
            `<span class="inline-flex items-center gap-1 text-[9px] text-white/60"><span aria-hidden="true" class="h-1.5 w-4 rounded-full" style="background-color:${escapeAttribute(
              band.color || '#38bdf8'
            )}"></span>${escapeAttribute(band.label)}</span>`
        )
        .join('')}</div>
    </div>`;

    const emit = (type, detail) => this.dispatchEvent(new CustomEvent(type, { detail }));

    this.querySelector('[data-radar-play]')?.addEventListener('click', () => emit('toggle-play'));
    this.querySelectorAll('[data-radar-range]').forEach((button) => {
      button.addEventListener('click', () =>
        emit('range-change', { range: button.getAttribute('data-radar-range') })
      );
    });

    const track = this.querySelector('[data-radar-track]');
    const emitFrame = (index) => emit('frame-change', { index: Math.max(0, Math.min(frames.length - 1, index)) });
    track?.addEventListener('click', (event) => {
      const rect = track.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / width));
      emitFrame(Math.round(ratio * (frames.length - 1)));
    });
    track?.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowRight') emitFrame(active + 1);
      if (event.key === 'ArrowLeft') emitFrame(active - 1);
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('radar-timeline-scrubber')) {
  customElements.define('radar-timeline-scrubber', RadarTimelineScrubberElement);
}
export default RadarTimelineScrubberElement;
