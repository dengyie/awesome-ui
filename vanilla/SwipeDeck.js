/**
 * SwipeDeck - Vanilla Web Component
 * Usage: <swipe-deck cards='[{"id":"1","name":"Ava","age":27}]'></swipe-deck>
 * Attributes: cards (JSON), index, empty-text, pass-label, super-label, like-label, surface-class
 * Events: swipe {card, direction}, action {action, card}, index-change {index}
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

const initialOf = (name) => (String(name).trim().charAt(0) || '?').toUpperCase();

const ACTION_DIRECTION = { pass: 'left', like: 'right', superlike: 'up' };

export class SwipeDeckElement extends HTMLElement {
  static get observedAttributes() {
    return ['cards', 'index', 'empty-text', 'pass-label', 'super-label', 'like-label', 'surface-class'];
  }

  connectedCallback() {
    this._onKey = (event) => {
      if (!this._currentCard()) return;
      if (event.key === 'ArrowLeft') this.act('pass');
      else if (event.key === 'ArrowRight') this.act('like');
      else if (event.key === 'ArrowUp') this.act('superlike');
    };
    const view = this.ownerDocument && this.ownerDocument.defaultView;
    if (view) view.addEventListener('keydown', this._onKey);
    this.render();
  }

  disconnectedCallback() {
    const view = this.ownerDocument && this.ownerDocument.defaultView;
    if (this._onKey && view) view.removeEventListener('keydown', this._onKey);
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

  get cards() {
    const list = parseJson(this.getAttribute('cards'), []);
    return Array.isArray(list) ? list.filter((card) => card && card.id && card.name) : [];
  }

  get index() {
    const cards = this.cards;
    const controlled = numberAttr(this, 'index');
    const raw = typeof controlled === 'number' ? controlled : typeof this._index === 'number' ? this._index : 0;
    return Math.max(0, Math.min(raw, cards.length));
  }

  _currentCard() {
    return this.cards[this.index];
  }

  act(action) {
    const card = this._currentCard();
    if (!card) return;
    this.dispatchEvent(new CustomEvent('action', { detail: { action, card }, bubbles: true }));
    this.dispatchEvent(new CustomEvent('swipe', { detail: { card, direction: ACTION_DIRECTION[action] }, bubbles: true }));
    const next = this.index + 1;
    this._index = next;
    this.dispatchEvent(new CustomEvent('index-change', { detail: { index: next }, bubbles: true }));
    this.render();
  }

  _cardArt(card) {
    return card.image
      ? `<img src="${escapeAttribute(card.image)}" alt="${escapeAttribute(
          card.name
        )}" draggable="false" class="h-full w-full object-cover" />`
      : `<div class="flex h-full items-center justify-center bg-gradient-to-br from-blue-500 to-violet-600 text-6xl font-bold text-white/80">${escapeAttribute(
          initialOf(card.name)
        )}</div>`;
  }

  render() {
    this._applyHostClass('block w-full');
    const cards = this.cards;
    const card = cards[this.index];
    const behind = cards[this.index + 1];
    const emptyText = this.getAttribute('empty-text') || "You're all caught up. Check back later for new profiles.";
    const passLabel = this.getAttribute('pass-label') || 'Pass';
    const superLabel = this.getAttribute('super-label') || 'Super like';
    const likeLabel = this.getAttribute('like-label') || 'Like';

    if (!card) {
      this.innerHTML = `<section data-swipe-empty class="rounded-2xl border border-dashed border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-950">
        <span aria-hidden="true" class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M9 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0" /><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2" /><path d="M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.87" /></svg>
        </span>
        <p class="mt-3 text-[13px] font-medium text-zinc-600 dark:text-zinc-300">${escapeAttribute(emptyText)}</p>
      </section>`;
      return;
    }

    const meta = Array.isArray(card.meta) && card.meta.length
      ? `<div data-swipe-meta class="mt-2 flex flex-wrap gap-1">${card.meta
          .map(
            (tag) =>
              `<span class="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-medium backdrop-blur">${escapeAttribute(tag)}</span>`
          )
          .join('')}</div>`
      : '';

    this.innerHTML = `<section data-swipe-deck class="select-none">
      <div class="relative h-[380px]">
        ${
          behind
            ? `<article aria-hidden="true" data-swipe-card-behind class="absolute inset-x-4 top-2 h-full origin-bottom scale-[0.96] overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 opacity-70 dark:border-zinc-800 dark:bg-zinc-900">${this._cardArt(
                behind
              )}</article>`
            : ''
        }
        <article data-swipe-card="${escapeAttribute(card.id)}" class="absolute inset-0 overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          ${this._cardArt(card)}
          <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-16 text-white">
            <p data-swipe-name class="flex items-center gap-1.5 text-xl font-bold tracking-tight">${escapeAttribute(card.name)}${
              typeof card.age === 'number' ? `<span class="font-normal text-white/80">${card.age}</span>` : ''
            }${
              card.verified
                ? `<span data-swipe-verified class="inline-flex items-center gap-0.5 rounded-full bg-white/20 px-1.5 py-0.5 text-[9px] font-medium backdrop-blur"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>Verified</span>`
                : ''
            }</p>
            ${card.subtitle ? `<p class="mt-0.5 text-[12px] text-white/80">${escapeAttribute(card.subtitle)}</p>` : ''}
            ${card.bio ? `<p class="mt-1.5 line-clamp-2 text-[11px] leading-4 text-white/75">${escapeAttribute(card.bio)}</p>` : ''}
            ${meta}
          </div>
        </article>
      </div>

      <div data-swipe-actions class="mt-4 flex items-center justify-center gap-3">
        <button type="button" data-swipe-action="pass" aria-label="${escapeAttribute(passLabel)}" title="${escapeAttribute(
          passLabel
        )}" class="flex h-12 w-12 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm transition-transform hover:scale-105 hover:text-rose-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke-linecap="round" /></svg>
        </button>
        <button type="button" data-swipe-action="superlike" aria-label="${escapeAttribute(superLabel)}" title="${escapeAttribute(
          superLabel
        )}" class="flex h-11 w-11 items-center justify-center rounded-full border border-zinc-200 bg-white text-amber-500 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" /></svg>
        </button>
        <button type="button" data-swipe-action="like" aria-label="${escapeAttribute(likeLabel)}" title="${escapeAttribute(
          likeLabel
        )}" class="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm transition-transform hover:scale-105 hover:bg-blue-700">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      </div>

      <p data-swipe-counter class="mt-2 text-center text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">${
        this.index + 1
      } / ${cards.length}</p>
    </section>`;

    this.querySelectorAll('[data-swipe-action]').forEach((button) => {
      button.addEventListener('click', () => this.act(button.getAttribute('data-swipe-action') || 'pass'));
    });
  }
}

if (!customElements.get('swipe-deck')) {
  customElements.define('swipe-deck', SwipeDeckElement);
}