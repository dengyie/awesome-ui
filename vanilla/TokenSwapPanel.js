/**
 * TokenSwapPanel - Vanilla Web Component
 * Usage: <token-swap-panel from-symbol="ETH" to-symbol="USDC" rate="3245.5"></token-swap-panel>
 * Attributes: from-symbol, from-name, to-symbol, to-name, rate, fee-percent,
 *   from-amount, balance, sources (JSON), title, cta-label, surface-class
 * Events: change {fromAmount, toAmount}, select-token {side}, swap,
 *   submit {fromAmount, toAmount, rate}, source-change {id, checked}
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

const formatAmount = (value, maxDigits = 6) =>
  Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: maxDigits }) : '0';

export class TokenSwapPanelElement extends HTMLElement {
  static get observedAttributes() {
    return [
      'from-symbol',
      'from-name',
      'to-symbol',
      'to-name',
      'rate',
      'fee-percent',
      'from-amount',
      'balance',
      'sources',
      'title',
      'cta-label',
      'surface-class',
    ];
  }

  constructor() {
    super();
    this._sources = [];
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback(name) {
    if (name === 'sources') this._sources = [];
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

  get config() {
    return {
      fromSymbol: this.getAttribute('from-symbol') || 'ETH',
      fromName: this.getAttribute('from-name') ?? 'Ethereum',
      toSymbol: this.getAttribute('to-symbol') || 'USDC',
      toName: this.getAttribute('to-name') ?? 'USD Coin',
      rate: numberAttr(this, 'rate') ?? 3245.5,
      feePercent: numberAttr(this, 'fee-percent') ?? 0.1,
      fromAmount: numberAttr(this, 'from-amount') ?? 0,
      balance: numberAttr(this, 'balance'),
      title: this.getAttribute('title') || 'Swap',
      ctaLabel: this.getAttribute('cta-label') || 'Review swap',
      surface: this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950',
    };
  }

  get sources() {
    if (!this._sources.length) {
      const list = parseJson(this.getAttribute('sources'), []);
      this._sources = Array.isArray(list)
        ? list.filter((source) => source && source.id).map((source) => ({
            id: String(source.id),
            label: String(source.label ?? source.id),
            checked: Boolean(source.checked),
          }))
        : [];
    }
    return this._sources;
  }

  _currentAmount() {
    const input = this.querySelector('[data-swap-input="from"]');
    if (input) return Math.max(0, Number(String(input.value).replace(/[^\d.]/g, '')) || 0);
    return typeof this._amount === 'number' ? this._amount : this.config.fromAmount;
  }

  _to(amount) {
    const cfg = this.config;
    return Math.max(0, amount) * Math.max(0, cfg.rate) * (1 - Math.max(0, cfg.feePercent) / 100);
  }

  _sync(amount) {
    const cfg = this.config;
    const out = this.querySelector('[data-swap-output]');
    const fee = this.querySelector('[data-swap-fee]');
    if (out) out.textContent = amount ? formatAmount(this._to(amount)) : '0.00';
    if (fee) fee.textContent = `${formatAmount(Math.max(0, amount) * Math.max(0, cfg.rate) * (Math.max(0, cfg.feePercent) / 100), 4)} ${cfg.toSymbol}`;
    return this._to(amount);
  }

  render() {
    const cfg = this.config;
    this._applyHostClass('block w-full');
    const amount = typeof this._amount === 'number' ? this._amount : cfg.fromAmount;
    const to = this._to(amount);
    const feeAmount = Math.max(0, amount) * Math.max(0, cfg.rate) * (Math.max(0, cfg.feePercent) / 100);
    const sources = this.sources;

    this.innerHTML = `<div data-token-swap class="rounded-2xl border border-zinc-200 ${cfg.surface} p-4 dark:border-zinc-800">
      <header class="flex items-center justify-between">
        <h3 data-swap-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
          cfg.title
        )}</h3>
        <span data-swap-fee-badge class="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-medium tabular-nums text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">${
          cfg.feePercent
        }% fee</span>
      </header>

      <div class="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You pay</span>
          ${
            typeof cfg.balance === 'number'
              ? `<span data-swap-balance class="text-[10px] tabular-nums text-zinc-400 dark:text-zinc-500">Balance ${formatAmount(
                  cfg.balance,
                  2
                )} ${escapeAttribute(cfg.fromSymbol)}</span>`
              : ''
          }
        </div>
        <div class="mt-1.5 flex items-center gap-2">
          <input data-swap-input="from" type="text" inputmode="decimal" value="${amount ? escapeAttribute(amount) : ''}" placeholder="0.00" aria-label="Amount of ${escapeAttribute(
      cfg.fromSymbol
    )} to pay" class="min-w-0 flex-1 bg-transparent text-2xl font-bold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-300 dark:text-zinc-50 dark:placeholder:text-zinc-700" />
          <button type="button" data-swap-token="from" aria-label="Change pay token, ${escapeAttribute(
            cfg.fromSymbol
          )}" class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800">
            <span aria-hidden="true" class="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[9px] font-bold text-white">${escapeAttribute(
              cfg.fromSymbol.slice(0, 1)
            )}</span>
            ${escapeAttribute(cfg.fromSymbol)}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
        ${cfg.fromName ? `<p class="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(cfg.fromName)}</p>` : ''}
      </div>

      <div class="relative flex justify-center">
        <button type="button" data-swap-flip aria-label="Flip swap direction" class="absolute -top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-600 shadow-sm transition-transform hover:scale-105 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      </div>

      <div class="mt-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 dark:border-zinc-800 dark:bg-zinc-900/50">
        <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">You receive</span>
        <div class="mt-1.5 flex items-center gap-2">
          <output data-swap-output class="min-w-0 flex-1 truncate text-2xl font-bold tabular-nums text-zinc-900 dark:text-zinc-50">${
            amount ? formatAmount(to) : '0.00'
          }</output>
          <button type="button" data-swap-token="to" aria-label="Change receive token, ${escapeAttribute(
            cfg.toSymbol
          )}" class="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800">
            <span aria-hidden="true" class="flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[9px] font-bold text-white">${escapeAttribute(
              cfg.toSymbol.slice(0, 1)
            )}</span>
            ${escapeAttribute(cfg.toSymbol)}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
        ${cfg.toName ? `<p class="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(cfg.toName)}</p>` : ''}
      </div>

      ${
        sources.length
          ? `<div data-swap-sources class="mt-3 flex flex-wrap items-center gap-1.5">
        <span class="text-[10px] font-medium text-zinc-400 dark:text-zinc-500">Pay from</span>
        ${sources
          .map(
            (source) => `<button type="button" data-swap-source="${escapeAttribute(source.id)}" aria-pressed="${
              source.checked
            }" class="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-medium transition-colors ${
              source.checked
                ? 'border-blue-500 bg-blue-50 text-blue-700 dark:border-blue-400/60 dark:bg-blue-950/40 dark:text-blue-300'
                : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'
            }"><span aria-hidden="true" class="flex h-3 w-3 items-center justify-center rounded-[3px] border ${
              source.checked ? 'border-blue-500 bg-blue-500 text-white' : 'border-zinc-300 dark:border-zinc-600'
            }">${
              source.checked
                ? '<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>'
                : ''
            }</span>${escapeAttribute(source.label)}</button>`
          )
          .join('')}
      </div>`
          : ''
      }

      <dl class="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
        <div class="flex items-center justify-between">
          <dt class="text-[11px] text-zinc-500 dark:text-zinc-400">Rate</dt>
          <dd data-swap-rate class="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">1 ${escapeAttribute(
            cfg.fromSymbol
          )} = ${formatAmount(cfg.rate, 2)} ${escapeAttribute(cfg.toSymbol)}</dd>
        </div>
        <div class="flex items-center justify-between">
          <dt class="text-[11px] text-zinc-500 dark:text-zinc-400">Fee (${cfg.feePercent}%)</dt>
          <dd data-swap-fee class="text-[11px] font-medium tabular-nums text-zinc-700 dark:text-zinc-200">${formatAmount(
            feeAmount,
            4
          )} ${escapeAttribute(cfg.toSymbol)}</dd>
        </div>
      </dl>

      <button type="button" data-swap-submit class="mt-3 w-full rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950">${escapeAttribute(
        cfg.ctaLabel
      )}</button>
    </div>`;

    const input = this.querySelector('[data-swap-input="from"]');
    if (input) {
      input.addEventListener('input', () => {
        this._amount = Math.max(0, Number(String(input.value).replace(/[^\d.]/g, '')) || 0);
        const next = this._sync(this._amount);
        this.dispatchEvent(new CustomEvent('change', { detail: { fromAmount: this._amount, toAmount: next }, bubbles: true }));
      });
    }

    this.querySelectorAll('[data-swap-token]').forEach((button) => {
      button.addEventListener('click', () => {
        const side = button.getAttribute('data-swap-token') === 'to' ? 'to' : 'from';
        this.dispatchEvent(new CustomEvent('select-token', { detail: { side }, bubbles: true }));
      });
    });

    const flip = this.querySelector('[data-swap-flip]');
    if (flip) flip.addEventListener('click', () => this.dispatchEvent(new CustomEvent('swap', { bubbles: true })));

    this.querySelectorAll('[data-swap-source]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.getAttribute('data-swap-source') || '';
        const source = this.sources.find((item) => item.id === id);
        this._amount = this._currentAmount();
        if (source) source.checked = !source.checked;
        this.dispatchEvent(new CustomEvent('source-change', { detail: { id, checked: Boolean(source && source.checked) }, bubbles: true }));
        this.render();
      });
    });

    const submit = this.querySelector('[data-swap-submit]');
    if (submit) {
      submit.addEventListener('click', () => {
        const current = this._currentAmount();
        this.dispatchEvent(new CustomEvent('submit', { detail: { fromAmount: current, toAmount: this._to(current), rate: cfg.rate }, bubbles: true }));
      });
    }
  }
}

if (!customElements.get('token-swap-panel')) {
  customElements.define('token-swap-panel', TokenSwapPanelElement);
}