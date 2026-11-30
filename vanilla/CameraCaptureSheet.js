/**
 * CameraCaptureSheet - Vanilla Web Component
 * Usage: <camera-capture-sheet open mode="scan"></camera-capture-sheet>
 * Attributes: open, title, modes (JSON), mode, flash (off|on|auto), no-auto, hint, gallery-image
 * Events: close / flash-toggle {flash} / filter / auto-toggle {autoDetect} / mode-change {mode} / capture / gallery
 *
 * Presentational overlay only - it never calls getUserMedia. Consumers can drop
 * a live <video> into the viewfinder via a `data-camera-preview` child.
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

const DEFAULT_MODES = [
  { id: 'scan', label: 'Scan', icon: 'image' },
  { id: 'photo', label: 'Photo', icon: 'sparkles' },
  { id: 'video', label: 'Video', icon: 'zap' },
];

const NEXT_FLASH = { off: 'on', on: 'auto', auto: 'off' };

const parseModes = (raw) => {
  if (!raw) return DEFAULT_MODES;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_MODES;
  } catch {
    return DEFAULT_MODES;
  }
};

export class CameraCaptureSheetElement extends HTMLElement {
  static get observedAttributes() {
    return ['open', 'title', 'modes', 'mode', 'flash', 'no-auto', 'hint', 'gallery-image'];
  }

  constructor() {
    super();
    this._onKey = (event) => {
      if (!this.hasAttribute('open') || event.key !== 'Escape') return;
      event.preventDefault();
      this._emit('close');
    };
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

  _emit(type, detail = {}) {
    this.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }));
  }

  render() {
    if (!this.hasAttribute('open')) {
      this.innerHTML = '';
      this._applyHostClass('');
      return;
    }
    this._applyHostClass('block');

    const title = this.getAttribute('title') || 'Scan document';
    const modes = parseModes(this.getAttribute('modes'));
    const mode = this.getAttribute('mode') || 'scan';
    const flash = ['on', 'auto'].includes(this.getAttribute('flash')) ? this.getAttribute('flash') : 'off';
    const autoDetect = !this.hasAttribute('no-auto');
    const hint = this.getAttribute('hint') || 'Align the document inside the frame';
    const galleryImage = this.getAttribute('gallery-image') || '';

    // Preserve a consumer-supplied live preview (<video data-camera-preview>) across re-renders.
    const preview = this.querySelector('[data-camera-preview]');

    const modeHtml = modes
      .map((entry) => {
        const active = entry.id === mode;
        return `<button type="button" data-camera-mode="${escapeAttribute(entry.id)}" data-camera-mode-active="${
          active ? 'true' : 'false'
        }" aria-pressed="${active ? 'true' : 'false'}"
          class="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors ${
            active ? 'bg-white text-zinc-900' : 'text-zinc-400 hover:text-white'
          }">${entry.icon ? uiIcon(entry.icon, { size: 14 }) : ''}${escapeAttribute(entry.label)}</button>`;
      })
      .join('');

    this.innerHTML = `<div data-camera-sheet role="dialog" aria-modal="true" aria-label="${escapeAttribute(title)}"
        class="fixed inset-0 z-50 flex flex-col bg-zinc-950 text-white">
      <div data-camera-topbar class="flex items-center justify-between px-4 py-3">
        <button type="button" data-camera-close aria-label="Close camera"
          class="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white">${uiIcon('x', { size: 20 })}</button>
        <p data-camera-title class="text-sm font-semibold tracking-wide">${escapeAttribute(title)}</p>
        <div class="flex items-center gap-1">
          <button type="button" data-camera-flash data-camera-flash-state="${flash}" aria-label="Flash ${flash}"
            aria-pressed="${flash !== 'off'}"
            class="rounded-full p-2 transition-colors ${
              flash === 'off' ? 'text-zinc-300 hover:text-white' : 'bg-white/15 text-amber-300 hover:text-amber-200'
            }">${uiIcon('zap', { size: 18 })}</button>
          <button type="button" data-camera-filter aria-label="Filters"
            class="rounded-full p-2 text-zinc-300 transition-colors hover:bg-white/10 hover:text-white">${uiIcon('sparkles', { size: 18 })}</button>
          <button type="button" data-camera-auto aria-label="Auto capture" aria-pressed="${autoDetect}"
            class="rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              autoDetect ? 'bg-emerald-500/20 text-emerald-300' : 'text-zinc-400 hover:text-white'
            }">Auto</button>
        </div>
      </div>
      <div class="relative flex flex-1 items-center justify-center px-5">
        <div data-camera-viewfinder
          class="relative aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-b from-zinc-800 via-zinc-900 to-black">
          <span aria-hidden="true" data-camera-preview-slot
            class="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.10),transparent_60%)]"></span>
          <div data-camera-frame data-camera-frame-active="${autoDetect ? 'true' : 'false'}" aria-hidden="true"
            class="absolute inset-6 transition-opacity ${autoDetect ? 'opacity-100' : 'opacity-0'}">
            <span class="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-2 border-t-2 border-blue-400"></span>
            <span class="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-2 border-t-2 border-blue-400"></span>
            <span class="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-2 border-l-2 border-blue-400"></span>
            <span class="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-2 border-r-2 border-blue-400"></span>
          </div>
          <p data-camera-hint class="absolute inset-x-6 bottom-4 text-center text-[11px] leading-4 text-white/70">${escapeAttribute(
            hint
          )}</p>
        </div>
      </div>
      <div data-camera-modes class="flex justify-center gap-1 px-4 pt-3">${modeHtml}</div>
      <div class="flex items-center justify-between px-8 pb-8 pt-4">
        <button type="button" data-camera-gallery aria-label="Open gallery"
          class="h-11 w-11 overflow-hidden rounded-lg border border-white/20 bg-white/5">${
            galleryImage
              ? `<img src="${escapeAttribute(galleryImage)}" alt="" class="h-full w-full object-cover" />`
              : `<span class="flex h-full w-full items-center justify-center text-zinc-500">${uiIcon('image', { size: 18 })}</span>`
          }</button>
        <button type="button" data-camera-shutter aria-label="Take picture"
          class="group relative flex h-[72px] w-[72px] items-center justify-center rounded-full border-[3px] border-white/85 transition-transform active:scale-95">
          <span class="h-[58px] w-[58px] rounded-full bg-white transition-colors group-active:bg-zinc-200"></span>
        </button>
        <span aria-hidden="true" class="h-11 w-11"></span>
      </div>
    </div>`;

    if (preview) {
      const slot = this.querySelector('[data-camera-preview-slot]');
      if (slot) slot.replaceWith(preview);
    }

    this.querySelector('[data-camera-close]')?.addEventListener('click', () => this._emit('close'));
    this.querySelector('[data-camera-flash]')?.addEventListener('click', () => {
      this._emit('flash-toggle', { flash: NEXT_FLASH[flash] });
    });
    this.querySelector('[data-camera-filter]')?.addEventListener('click', () => this._emit('filter'));
    this.querySelector('[data-camera-auto]')?.addEventListener('click', () => {
      this._emit('auto-toggle', { autoDetect: !autoDetect });
    });
    this.querySelectorAll('[data-camera-mode]').forEach((button) => {
      button.addEventListener('click', () => {
        this._emit('mode-change', { mode: button.getAttribute('data-camera-mode') });
      });
    });
    this.querySelector('[data-camera-shutter]')?.addEventListener('click', () => this._emit('capture'));
    this.querySelector('[data-camera-gallery]')?.addEventListener('click', () => this._emit('gallery'));
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('camera-capture-sheet')) {
  customElements.define('camera-capture-sheet', CameraCaptureSheetElement);
}
export default CameraCaptureSheetElement;
