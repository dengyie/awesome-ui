/**
 * StoriesRail - Vanilla Web Component
 * Usage: <stories-rail items='[{"id":"s1","name":"Maya","seen":false}]' show-add></stories-rail>
 * Attributes: items (JSON), heading, add-label, show-add, surface-class
 * Events: select {id, index}, add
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

const initialsOf = (name) =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')
    .toUpperCase() || '?';

export class StoriesRailElement extends HTMLElement {
  static get observedAttributes() {
    return ['items', 'heading', 'add-label', 'show-add', 'surface-class'];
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

  get items() {
    const list = parseJson(this.getAttribute('items'), []);
    return Array.isArray(list) ? list.filter((item) => item && item.id && item.name) : [];
  }

  render() {
    const items = this.items;
    const showAdd = this.hasAttribute('show-add');
    if (!items.length && !showAdd) {
      this._applyHostClass('block');
      this.innerHTML = '';
      return;
    }

    this._applyHostClass('block w-full');
    const heading = this.getAttribute('heading') || 'Stories';
    const addLabel = this.getAttribute('add-label') || 'Your story';
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';

    const avatarHtml = (item) =>
      item.avatar
        ? `<img src="${escapeAttribute(item.avatar)}" alt="" class="h-full w-full rounded-full object-cover" loading="lazy" />`
        : `<span aria-hidden="true" class="flex h-full w-full items-center justify-center rounded-full bg-zinc-100 text-[13px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">${escapeAttribute(
            initialsOf(item.name)
          )}</span>`;

    const tilesHtml = items
      .map((item, index) => {
        const seen = item.seen === true;
        return `<li class="shrink-0">
          <button type="button" data-story-item="${escapeAttribute(item.id)}" data-story-seen="${seen}" aria-label="${escapeAttribute(
            `${item.name}${seen ? ' (seen)' : ' (new)'}`
          )}" class="group flex w-[68px] flex-col items-center gap-1.5">
            <span class="relative rounded-full p-[2px] ${
              seen ? 'bg-zinc-200 dark:bg-zinc-700' : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-fuchsia-600'
            }">
              <span class="flex h-14 w-14 items-center justify-center rounded-full bg-white p-[2px] dark:bg-zinc-950">
                <span class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full">${avatarHtml(
                  item
                )}${
                  item.live
                    ? '<span class="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-rose-600 px-1.5 py-px text-[8px] font-bold uppercase tracking-wide text-white">Live</span>'
                    : ''
                }</span>
              </span>
            </span>
            <span class="w-full truncate text-center text-[10px] ${
              seen ? 'text-zinc-400 dark:text-zinc-500' : 'font-medium text-zinc-700 dark:text-zinc-200'
            }">${escapeAttribute(item.name)}</span>
          </button>
        </li>`;
      })
      .join('');

    this.innerHTML = `<section class="rounded-2xl border border-zinc-200 ${surface} p-3.5 dark:border-zinc-800">
      <header class="flex items-center justify-between">
        <h3 data-stories-heading class="text-[12px] font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
          heading
        )}</h3>
        <span class="text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">${items.length}</span>
      </header>
      <ul data-stories-list class="mt-2.5 flex gap-3 overflow-x-auto pb-1">
        ${
          showAdd
            ? `<li class="shrink-0">
                <button type="button" data-story-add aria-label="${escapeAttribute(addLabel)}" class="group flex w-[68px] flex-col items-center gap-1.5">
                  <span class="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-zinc-300 text-zinc-400 transition-colors group-hover:border-zinc-400 group-hover:text-zinc-500 dark:border-zinc-700 dark:text-zinc-500">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  </span>
                  <span class="w-full truncate text-center text-[10px] font-medium text-zinc-500 dark:text-zinc-400">${escapeAttribute(
                    addLabel
                  )}</span>
                </button>
              </li>`
            : ''
        }
        ${tilesHtml}
      </ul>
    </section>`;

    this.querySelector('[data-story-add]')?.addEventListener('click', () => {
      this.dispatchEvent(new CustomEvent('add'));
    });

    this.querySelectorAll('[data-story-item]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.getAttribute('data-story-item');
        const index = items.findIndex((item) => item.id === id);
        this.dispatchEvent(new CustomEvent('select', { detail: { id, index } }));
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('stories-rail')) {
  customElements.define('stories-rail', StoriesRailElement);
}
export default StoriesRailElement;
