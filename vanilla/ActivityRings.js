/**
 * ActivityRings - Vanilla Web Component
 * Usage: <activity-rings rings='[{"id":"move","label":"Move","value":420,"goal":600,"unit":"kcal"}]'></activity-rings>
 * Attributes: rings (JSON), size, stroke-width, gap, no-legend, caption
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

// Number(null) === 0, so a missing attribute must not silently become 0.
const intAttr = (el, name, fallback) => {
  const raw = el.getAttribute(name);
  const num = raw === null ? NaN : Number(raw);
  return Number.isFinite(num) ? num : fallback;
};

const TONES = {
  rose: '#f43f5e',
  emerald: '#10b981',
  sky: '#0ea5e9',
  amber: '#f59e0b',
  indigo: '#6366f1',
  violet: '#8b5cf6',
};

const fmt = (n) => (Number.isFinite(n) ? Number(n).toLocaleString('en-US') : '0');

export class ActivityRingsElement extends HTMLElement {
  static get observedAttributes() {
    return ['rings', 'size', 'stroke-width', 'gap', 'no-legend', 'caption'];
  }

  get rings() {
    const list = parseJson(this.getAttribute('rings'), []);
    return Array.isArray(list) ? list.filter((ring) => ring && ring.id && ring.label) : [];
  }

  set rings(list) {
    this.setAttribute('rings', JSON.stringify(list || []));
  }

  get size() {
    return Math.max(40, intAttr(this, 'size', 176));
  }

  get strokeWidth() {
    return Math.max(1, intAttr(this, 'stroke-width', 14));
  }

  get gap() {
    return Math.max(0, intAttr(this, 'gap', 4));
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

  _radius(index) {
    return this.size / 2 - this.strokeWidth / 2 - index * (this.strokeWidth + this.gap);
  }

  _ratio(ring) {
    const goal = ring.goal > 0 ? ring.goal : 1;
    return Math.max(0, Math.min(1, ring.value / goal));
  }

  _color(ring) {
    return TONES[ring.tone] || TONES.rose;
  }

  render() {
    const list = this.rings.slice(0, 4);
    if (!list.length) {
      this._applyHostClass('block');
      this.innerHTML = '';
      return;
    }

    this._applyHostClass('flex flex-col items-center gap-4 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950 sm:flex-row sm:items-center sm:gap-6');
    const center = this.size / 2;
    const label = list.map((ring) => `${ring.label} ${fmt(ring.value)} of ${fmt(ring.goal)}`).join(', ');

    const circles = list
      .map((ring, index) => {
        const radius = this._radius(index);
        const circumference = 2 * Math.PI * radius;
        const ratio = this._ratio(ring);
        return `<g data-ring-id="${escapeAttribute(ring.id)}" data-ring-ratio="${ratio.toFixed(3)}">
          <circle cx="${center}" cy="${center}" r="${radius.toFixed(3)}" fill="none" stroke-width="${this.strokeWidth}" class="stroke-zinc-100 dark:stroke-zinc-800" />
          <circle cx="${center}" cy="${center}" r="${radius.toFixed(3)}" fill="none" stroke="${this._color(ring)}" stroke-width="${
            this.strokeWidth
          }" stroke-linecap="round" stroke-dasharray="${circumference.toFixed(3)} ${circumference.toFixed(
            3
          )}" stroke-dashoffset="${(circumference * (1 - ratio)).toFixed(3)}" transform="rotate(-90 ${center} ${center})" />
        </g>`;
      })
      .join('');

    const legend = this.hasAttribute('no-legend')
      ? ''
      : `<div class="w-full min-w-0 space-y-2.5">${list
          .map((ring) => {
            const goal = ring.goal > 0 ? ring.goal : 1;
            const pct = Math.round((ring.value / goal) * 100);
            const done = pct >= 100;
            return `<div data-ring-legend="${escapeAttribute(ring.id)}" class="flex items-center justify-between gap-3">
              <span class="flex min-w-0 items-center gap-2">
                <span aria-hidden="true" class="h-2.5 w-2.5 shrink-0 rounded-full" style="background-color:${this._color(ring)}"></span>
                <span class="truncate text-[12px] font-medium text-zinc-700 dark:text-zinc-200">${escapeAttribute(ring.label)}</span>
              </span>
              <span class="flex items-baseline gap-1.5">
                <span class="tabular-nums text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">${fmt(ring.value)}</span>
                <span class="text-[11px] text-zinc-400 dark:text-zinc-500">/ ${fmt(ring.goal)} ${escapeAttribute(ring.unit || '')}</span>
                <span class="rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                  done
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                    : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                }">${pct}%</span>
              </span>
            </div>`;
          })
          .join('')}${
          this.getAttribute('caption')
            ? `<p class="text-[11px] leading-4 text-zinc-400 dark:text-zinc-500">${escapeAttribute(this.getAttribute('caption'))}</p>`
            : ''
        }</div>`;

    this.innerHTML = `<svg width="${this.size}" height="${this.size}" viewBox="0 0 ${this.size} ${
      this.size
    }" role="img" aria-label="${escapeAttribute(label)}" class="shrink-0">${circles}</svg>${legend}`;
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('activity-rings')) {
  customElements.define('activity-rings', ActivityRingsElement);
}
export default ActivityRingsElement;
