/**
 * SkeletonChatScreen - Vanilla Web Component
 * Chat loading placeholder — conversation list rows (avatar circle + bars) and
 * a message thread (avatar + alternating bubble bars), gray pulse animation.
 * Pure placeholder markup: aria-hidden, no events.
 *
 * Usage: <skeleton-chat-screen variant="two-pane"></skeleton-chat-screen>
 * Attributes: variant ('two-pane'|'thread'|'list'), list-rows, thread-rows, animated ('false' disables pulse)
 * No properties or events (static placeholder).
 */
const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

export class SkeletonChatScreenElement extends HTMLElement {
  static get observedAttributes() {
    return ['variant', 'list-rows', 'thread-rows', 'animated'];
  }

  constructor() {
    super();
  }

  attributeChangedCallback() {
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  get variant() {
    const value = this.getAttribute('variant');
    return value === 'thread' || value === 'list' ? value : 'two-pane';
  }

  render() {
    const variant = this.variant;
    const listRows = Math.max(0, Number(this.getAttribute('list-rows')) || 8);
    const threadRows = Math.max(0, Number(this.getAttribute('thread-rows')) || 6);
    const animated = this.getAttribute('animated') !== 'false';
    const pulse = animated ? 'animate-pulse' : '';
    const BAR_WIDTHS = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6'];

    const listRowsHtml = Array.from({ length: listRows })
      .map((_, index) => `<div data-skeleton-chat-row="${index}" class="flex items-center gap-3 px-3 py-3">
          <span data-skeleton-avatar class="h-8 w-8 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700 ${pulse}"></span>
          <span class="flex min-w-0 flex-1 flex-col gap-1.5">
            <span data-skeleton-bar class="h-2.5 w-1/3 rounded-full bg-zinc-200 dark:bg-zinc-700 ${pulse}"></span>
            <span data-skeleton-bar class="h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700 ${BAR_WIDTHS[index % BAR_WIDTHS.length]} ${pulse}"></span>
          </span>
        </div>`)
      .join('');

    const threadRowsHtml = Array.from({ length: threadRows })
      .map((_, index) => {
        const flip = index % 2 === 1 ? 'flex-row-reverse' : '';
        const align = index % 2 === 1 ? 'items-end' : 'items-stretch';
        const shortBar = index % 3 === 0 ? 'w-1/2' : 'w-2/3';
        return `<div data-skeleton-chat-message="${index}" class="flex items-start gap-3 ${flip}">
          <span data-skeleton-avatar class="h-8 w-8 shrink-0 rounded-full bg-zinc-200 dark:bg-zinc-700 ${pulse}"></span>
          <span class="flex max-w-[70%] flex-col gap-1.5 rounded-2xl bg-zinc-100 px-3 py-2.5 dark:bg-zinc-800 ${align}">
            <span data-skeleton-bar class="h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700 ${BAR_WIDTHS[index % BAR_WIDTHS.length]} ${pulse}"></span>
            <span data-skeleton-bar class="h-2.5 rounded-full bg-zinc-200 dark:bg-zinc-700 ${shortBar} ${pulse}"></span>
          </span>
        </div>`;
      })
      .join('');

    const listPane =
      variant === 'two-pane' || variant === 'list'
        ? `<div class="overflow-hidden ${variant === 'two-pane' ? 'md:w-56 md:border-r md:border-zinc-200 dark:md:border-zinc-800' : ''}">
            <div data-skeleton-chat-list class="divide-y divide-zinc-100 dark:divide-zinc-800">${listRowsHtml}</div>
          </div>`
        : '';
    const threadPane =
      variant === 'two-pane' || variant === 'thread'
        ? `<div class="flex-1"><div data-skeleton-chat-thread class="flex flex-col gap-4 px-3 py-4">${threadRowsHtml}</div></div>`
        : '';

    this.innerHTML = `
      <div data-skeleton-chat data-skeleton-chat-variant="${escapeAttribute(variant)}" aria-hidden="true" class="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        ${listPane}${threadPane}
      </div>`;
  }
}

export default SkeletonChatScreenElement;

if (!customElements.get('skeleton-chat-screen')) {
  customElements.define('skeleton-chat-screen', SkeletonChatScreenElement);
}
