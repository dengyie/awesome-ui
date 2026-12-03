/**
 * AffordabilityCalculator - Vanilla Web Component
 * Usage: <affordability-calculator down-payment="100000" annual-income="120000"></affordability-calculator>
 * Attributes: title, down-payment, annual-income, monthly-debt, interest-rate,
 *   term-years, dti-ratio, currency, disclaimer, primary-label, secondary-label, surface-class
 * Events: change {downPayment, estimate}, edit, primary {estimate}, secondary {estimate}
 */
const escapeAttribute = (value) =>
  String(value).replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char]));

const numberAttr = (el, name) => {
  const raw = el.getAttribute(name);
  if (raw === null || raw === '') return undefined;
  const num = Number(raw);
  return Number.isFinite(num) ? num : undefined;
};

const formatMoney = (value, currency) => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${Math.round(value).toLocaleString('en-US')}`;
  }
};

const computeEstimate = (downPayment, annualIncome, monthlyDebt, interestRate, termYears, dtiRatio) => {
  const down = Math.max(0, Number.isFinite(downPayment) ? downPayment : 0);
  const income = Math.max(0, Number.isFinite(annualIncome) ? annualIncome : 0);
  const debt = Math.max(0, Number.isFinite(monthlyDebt) ? monthlyDebt : 0);
  const months = Math.max(1, Math.round(termYears * 12));
  const monthlyRate = Math.max(0, interestRate) / 1200;
  const maxPayment = Math.max(0, (income / 12) * dtiRatio - debt);
  const loanAmount =
    monthlyRate === 0
      ? maxPayment * months
      : (maxPayment * (1 - Math.pow(1 + monthlyRate, -months))) / monthlyRate;
  const maxHomePrice = down + loanAmount;
  return {
    maxHomePrice: Math.round(maxHomePrice),
    maxPayment: Math.round(maxPayment),
    loanAmount: Math.round(loanAmount),
    downPayment: Math.round(down),
    downPercent: maxHomePrice > 0 ? Math.round((down / maxHomePrice) * 100) : 0,
  };
};

export class AffordabilityCalculatorElement extends HTMLElement {
  static get observedAttributes() {
    return [
      'title',
      'down-payment',
      'annual-income',
      'monthly-debt',
      'interest-rate',
      'term-years',
      'dti-ratio',
      'currency',
      'disclaimer',
      'primary-label',
      'secondary-label',
      'surface-class',
    ];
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

  get config() {
    return {
      title: this.getAttribute('title') || 'Home affordability',
      downPayment: numberAttr(this, 'down-payment') ?? 100000,
      annualIncome: numberAttr(this, 'annual-income') ?? 120000,
      monthlyDebt: numberAttr(this, 'monthly-debt') ?? 500,
      interestRate: numberAttr(this, 'interest-rate') ?? 6.5,
      termYears: numberAttr(this, 'term-years') ?? 30,
      dtiRatio: numberAttr(this, 'dti-ratio') ?? 0.36,
      currency: this.getAttribute('currency') || 'USD',
      disclaimer: this.getAttribute('disclaimer') || 'Estimates only. A lender will verify income, credit and assets.',
      primaryLabel: this.getAttribute('primary-label') || 'Get pre-qualified',
      secondaryLabel: this.getAttribute('secondary-label') || 'Save preferences',
      surface: this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950',
    };
  }

  _estimate(downPayment) {
    const cfg = this.config;
    return computeEstimate(downPayment, cfg.annualIncome, cfg.monthlyDebt, cfg.interestRate, cfg.termYears, cfg.dtiRatio);
  }

  _sync(downPayment) {
    const cfg = this.config;
    const value = this._estimate(downPayment);
    const price = this.querySelector('[data-affordability-row="max-home-price"] dd');
    const payment = this.querySelector('[data-affordability-row="max-payment"] dd');
    const loan = this.querySelector('[data-affordability-row="loan-amount"] dd');
    const downRow = this.querySelector('[data-affordability-row="down-percent"] dd');
    if (price) price.textContent = formatMoney(value.maxHomePrice, cfg.currency);
    if (payment) payment.textContent = `${formatMoney(value.maxPayment, cfg.currency)}/mo`;
    if (loan) loan.textContent = formatMoney(value.loanAmount, cfg.currency);
    if (downRow) downRow.textContent = `${formatMoney(value.downPayment, cfg.currency)} · ${value.downPercent}%`;
    return value;
  }

  render() {
    const cfg = this.config;
    this._applyHostClass('block w-full');
    const estimate = this._estimate(cfg.downPayment);
    const symbol = cfg.currency === 'USD' ? '$' : escapeAttribute(cfg.currency);

    const row = (key, label, value, strong) => `<div data-affordability-row="${key}" class="flex items-baseline justify-between gap-3 py-2">
      <dt class="text-[12px] text-zinc-500 dark:text-zinc-400">${escapeAttribute(label)}</dt>
      <dd class="text-right tabular-nums ${
        strong ? 'text-[15px] font-bold text-zinc-900 dark:text-zinc-50' : 'text-[12px] font-semibold text-zinc-700 dark:text-zinc-200'
      }">${escapeAttribute(value)}</dd>
    </div>`;

    this.innerHTML = `<div data-affordability class="rounded-2xl border border-zinc-200 ${cfg.surface} p-5 dark:border-zinc-800">
      <header class="flex items-start justify-between gap-3">
        <div>
          <h3 data-affordability-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
            cfg.title
          )}</h3>
          <p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">Based on your income, debts and ${cfg.interestRate}% rate over ${
      cfg.termYears
    } years</p>
        </div>
        <button type="button" data-affordability-edit class="inline-flex shrink-0 items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h4m4 0h8M4 16h8m4 0h4M8 6v4m8 4v4" stroke-linecap="round" /></svg>
          Edit
        </button>
      </header>

      <label class="mt-4 block">
        <span class="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Down payment</span>
        <span class="mt-1 flex items-center gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-zinc-700 dark:bg-zinc-900">
          <span aria-hidden="true" class="text-[13px] font-semibold text-zinc-400 dark:text-zinc-500">${symbol}</span>
          <input data-affordability-input type="text" inputmode="numeric" value="${estimate.downPayment.toLocaleString(
            'en-US'
          )}" aria-label="Down payment" class="w-full bg-transparent text-[15px] font-semibold tabular-nums text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50" />
        </span>
      </label>

      <div class="mt-4 rounded-xl border border-zinc-100 bg-zinc-50/60 px-3.5 py-1 dark:border-zinc-800 dark:bg-zinc-900/50">
        <div class="flex items-center justify-between py-2">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">What you could afford</span>
          <span class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-600 dark:bg-blue-950/50 dark:text-blue-300">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m3 17 6-6 4 4 8-8M14 7h7v7" stroke-linecap="round" stroke-linejoin="round" /></svg>
            ${Math.round(cfg.dtiRatio * 100)}% DTI
          </span>
        </div>
        <dl data-affordability-results class="divide-y divide-zinc-100 dark:divide-zinc-800">
          ${row('max-home-price', 'Max home price', formatMoney(estimate.maxHomePrice, cfg.currency), true)}
          ${row('max-payment', 'Max monthly payment', `${formatMoney(estimate.maxPayment, cfg.currency)}/mo`, false)}
          ${row('loan-amount', 'Estimated loan', formatMoney(estimate.loanAmount, cfg.currency), false)}
          ${row('down-percent', 'Down payment', `${formatMoney(estimate.downPayment, cfg.currency)} · ${estimate.downPercent}%`, false)}
        </dl>
      </div>

      <div class="mt-4 grid gap-2 sm:grid-cols-2">
        <button type="button" data-affordability-primary class="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950">
          ${escapeAttribute(cfg.primaryLabel)}
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <button type="button" data-affordability-secondary class="inline-flex items-center justify-center gap-1.5 rounded-xl border border-zinc-200 px-4 py-2.5 text-[13px] font-semibold text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">
          ${escapeAttribute(cfg.secondaryLabel)}
        </button>
      </div>

      <p data-affordability-disclaimer class="mt-3 text-center text-[10px] leading-4 text-zinc-400 dark:text-zinc-500">${escapeAttribute(
        cfg.disclaimer
      )}</p>
    </div>`;

    const input = this.querySelector('[data-affordability-input]');
    if (input) {
      input.addEventListener('input', () => {
        const down = Math.max(0, Number(String(input.value).replace(/[^\d.]/g, '')) || 0);
        const value = this._sync(down);
        this.dispatchEvent(new CustomEvent('change', { detail: { downPayment: down, estimate: value }, bubbles: true }));
      });
      input.addEventListener('blur', () => {
        const down = Math.max(0, Number(String(input.value).replace(/[^\d.]/g, '')) || 0);
        input.value = down.toLocaleString('en-US');
        this._sync(down);
      });
    }

    const edit = this.querySelector('[data-affordability-edit]');
    if (edit) edit.addEventListener('click', () => this.dispatchEvent(new CustomEvent('edit', { bubbles: true })));

    const primary = this.querySelector('[data-affordability-primary]');
    if (primary) {
      primary.addEventListener('click', () => {
        const down = Math.max(0, Number(String(input?.value || cfg.downPayment).replace(/[^\d.]/g, '')) || 0);
        this.dispatchEvent(new CustomEvent('primary', { detail: { estimate: this._estimate(down) }, bubbles: true }));
      });
    }

    const secondary = this.querySelector('[data-affordability-secondary]');
    if (secondary) {
      secondary.addEventListener('click', () => {
        const down = Math.max(0, Number(String(input?.value || cfg.downPayment).replace(/[^\d.]/g, '')) || 0);
        this.dispatchEvent(new CustomEvent('secondary', { detail: { estimate: this._estimate(down) }, bubbles: true }));
      });
    }
  }
}

if (!customElements.get('affordability-calculator')) {
  customElements.define('affordability-calculator', AffordabilityCalculatorElement);
}