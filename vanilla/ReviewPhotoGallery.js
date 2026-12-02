/**
 * ReviewPhotoGallery - Vanilla Web Component
 * Usage: <review-photo-gallery reviews='[{"id":"r1","author":"Maya","date":"2 days ago","rating":5,"body":"Soft cotton","photos":[{"url":"..."}]}]'></review-photo-gallery>
 * Attributes: reviews (JSON), rating, count, distribution (JSON), heading, filter, surface-class
 * Events: filter-change {stars}, photo-click {reviewId, index, url}, helpful {reviewId, helpful}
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

const STAR_TIERS = [5, 4, 3, 2, 1];

const starRow = (value, size) => {
  const filled = Math.round(value);
  return `<span class="inline-flex items-center gap-0.5 text-amber-500" aria-hidden="true">${[1, 2, 3, 4, 5]
    .map(
      (star) =>
        `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${
          star <= filled ? 'currentColor' : 'none'
        }" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="${
          star <= filled ? 'text-amber-500' : 'text-zinc-300 dark:text-zinc-600'
        }"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" /></svg>`
    )
    .join('')}</span>`;
};

const initialOf = (name) => (String(name).trim().charAt(0) || '?').toUpperCase();

export class ReviewPhotoGalleryElement extends HTMLElement {
  static get observedAttributes() {
    return ['reviews', 'rating', 'count', 'distribution', 'heading', 'filter', 'surface-class'];
  }

  connectedCallback() {
    if (this.__filter === undefined) {
      this._filter = numberAttr(this, 'filter') ?? null;
    }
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

  get reviews() {
    const list = parseJson(this.getAttribute('reviews'), []);
    return Array.isArray(list) ? list.filter((review) => review && review.id && review.author) : [];
  }

  get _buckets() {
    const given = parseJson(this.getAttribute('distribution'), []);
    if (Array.isArray(given) && given.length) return given;
    return STAR_TIERS.map((stars) => ({
      stars,
      count: this.reviews.filter((review) => Math.round(review.rating) === stars).length,
    }));
  }

  get _filter() {
    return this.__filter ?? null;
  }

  set _filter(value) {
    this.__filter = value;
  }

  _setFilter(stars) {
    this._filter = stars;
    this.render();
    this.dispatchEvent(new CustomEvent('filter-change', { detail: { stars } }));
  }

  render() {
    this._applyHostClass('block w-full');
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';
    const heading = this.getAttribute('heading') || 'Customer reviews';
    const reviews = this.reviews;
    const buckets = this._buckets;
    const filter = this._filter;
    const total = numberAttr(this, 'count') ?? reviews.length;
    const givenRating = numberAttr(this, 'rating');
    const average =
      givenRating !== undefined
        ? givenRating
        : reviews.length
          ? reviews.reduce((sum, review) => sum + (Number(review.rating) || 0), 0) / reviews.length
          : 0;
    const maxBucket = Math.max(1, ...buckets.map((bucket) => Number(bucket.count) || 0));
    const visible = reviews.filter(
      (review) => filter === null || Math.round(Number(review.rating) || 0) === filter
    );

    const distHtml = buckets
      .map((bucket) => {
        const stars = Number(bucket.stars);
        const count = Number(bucket.count) || 0;
        const pct = Math.round((count / Math.max(1, total)) * 100);
        const width = Math.max(count ? 4 : 0, Math.round((count / maxBucket) * 100));
        const active = filter === stars;
        return `<button type="button" data-review-dist-row="${stars}" aria-pressed="${active}"
          class="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors ${
            active ? 'bg-amber-50 dark:bg-amber-950/30' : 'hover:bg-zinc-50 dark:hover:bg-zinc-900'
          }">
          <span class="w-8 shrink-0 text-[11px] font-medium tabular-nums text-zinc-600 dark:text-zinc-300">${stars}★</span>
          <span aria-hidden="true" class="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
            <span data-review-bar="${stars}" class="block h-full rounded-full bg-amber-400" style="width:${width}%"></span>
          </span>
          <span class="w-9 shrink-0 text-right text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">${pct}%</span>
        </button>`;
      })
      .join('');

    const cardsHtml = visible.length
      ? visible
          .map((review) => {
            const photos = Array.isArray(review.photos) ? review.photos.filter((photo) => photo && photo.url) : [];
            const photosHtml = photos.length
              ? `<div data-review-photos class="mt-2.5 flex gap-2 overflow-x-auto pb-1">${photos
                  .map(
                    (photo, index) =>
                      `<button type="button" data-review-photo="${index}" class="group relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-zinc-100 ring-1 ring-zinc-200 transition-transform hover:-translate-y-0.5 dark:bg-zinc-800 dark:ring-zinc-700">
                        <img src="${escapeAttribute(photo.url)}" alt="${escapeAttribute(
                          photo.alt || `${review.author} photo ${index + 1}`
                        )}" class="h-full w-full object-cover" loading="lazy" />
                      </button>`
                  )
                  .join('')}</div>`
              : '';
            return `<article data-review-card="${escapeAttribute(review.id)}" class="rounded-xl border border-zinc-100 p-3.5 dark:border-zinc-800">
              <div class="flex items-center gap-2.5">
                <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-[12px] font-semibold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">${escapeAttribute(
                  initialOf(review.author)
                )}</span>
                <div class="min-w-0 flex-1">
                  <p class="flex items-center gap-1.5 truncate text-[12px] font-semibold text-zinc-900 dark:text-zinc-50">${escapeAttribute(
                    review.author
                  )}${
                    review.verified
                      ? '<span class="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9px] font-medium text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">✓ Verified</span>'
                      : ''
                  }</p>
                  <div class="mt-0.5 flex items-center gap-2">${starRow(Number(review.rating) || 0, 11)}<span class="text-[10px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(
                    review.date
                  )}</span></div>
                </div>
              </div>
              <p data-review-body class="mt-2 text-[12px] leading-5 text-zinc-600 dark:text-zinc-300">${escapeAttribute(
                review.body
              )}</p>
              ${photosHtml}
              <div class="mt-2.5 flex items-center justify-end">
                <button type="button" data-review-helpful="${escapeAttribute(review.id)}" class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14V4a2 2 0 0 1 2-2h2l1 6h6a2 2 0 0 1 2 2l-1 7a2 2 0 0 1-2 2H9l-2-3H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2h2" /></svg>
                  Helpful${typeof review.helpful === 'number' ? ` · ${review.helpful}` : ''}
                </button>
              </div>
            </article>`;
          })
          .join('')
      : `<p data-review-empty class="rounded-xl border border-dashed border-zinc-200 px-4 py-6 text-center text-[12px] text-zinc-400 dark:border-zinc-700 dark:text-zinc-500">No reviews match this rating yet.</p>`;

    this.innerHTML = `<div class="rounded-2xl border border-zinc-200 ${surface} p-5 dark:border-zinc-800">
      <header class="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 data-review-heading class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
            heading
          )}</h3>
          <p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">${total} review${
            total === 1 ? '' : 's'
          } · ${visible.length} shown</p>
        </div>
        ${
          filter !== null
            ? `<button type="button" data-review-clear class="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">Clear ${filter}★</button>`
            : ''
        }
      </header>
      <div data-review-summary class="mt-4 grid gap-5 sm:grid-cols-[130px_minmax(0,1fr)] sm:items-center">
        <div class="flex items-baseline gap-2 sm:block sm:text-center">
          <p data-review-average class="text-4xl font-bold leading-none tracking-tight text-zinc-900 dark:text-zinc-50">${average.toFixed(
            1
          )}</p>
          <div class="mt-1 flex items-center gap-1.5 sm:justify-center">${starRow(average, 14)}<span class="text-[11px] text-zinc-400 dark:text-zinc-500">out of 5</span></div>
        </div>
        <div class="space-y-1.5">${distHtml}</div>
      </div>
      <div data-review-list class="mt-5 space-y-3">${cardsHtml}</div>
    </div>`;

    this.querySelectorAll('[data-review-dist-row]').forEach((button) => {
      button.addEventListener('click', () => {
        const stars = Number(button.getAttribute('data-review-dist-row'));
        this._setFilter(this._filter === stars ? null : stars);
      });
    });
    this.querySelector('[data-review-clear]')?.addEventListener('click', () => this._setFilter(null));
    this.querySelectorAll('[data-review-card]').forEach((card) => {
      const review = reviews.find((item) => item.id === card.getAttribute('data-review-card'));
      if (!review) return;
      card.querySelectorAll('[data-review-photo]').forEach((button) => {
        button.addEventListener('click', () => {
          const index = Number(button.getAttribute('data-review-photo'));
          const photo = (review.photos || [])[index] || {};
          this.dispatchEvent(
            new CustomEvent('photo-click', { detail: { reviewId: review.id, index, url: photo.url || '' } })
          );
        });
      });
      card.querySelector('[data-review-helpful]')?.addEventListener('click', () => {
        this.dispatchEvent(
          new CustomEvent('helpful', { detail: { reviewId: review.id, helpful: review.helpful ?? 0 } })
        );
      });
    });
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('review-photo-gallery')) {
  customElements.define('review-photo-gallery', ReviewPhotoGalleryElement);
}
export default ReviewPhotoGalleryElement;
