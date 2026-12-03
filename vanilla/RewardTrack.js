/**
 * RewardTrack - Vanilla Web Component
 * Usage: <reward-track progress="7" target="14" rewards='[{"id":"1","label":"Chest","threshold":5}]'></reward-track>
 * Attributes: title, subtitle, progress, target, rewards (JSON), claim-label, claimed-label, surface-class
 * Events: claim {reward}, select {reward}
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

const formatInt = (value) => Number(value || 0).toLocaleString('en-US');

export class RewardTrackElement extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'subtitle', 'progress', 'target', 'rewards', 'claim-label', 'claimed-label', 'surface-class'];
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

  get rewards() {
    const list = parseJson(this.getAttribute('rewards'), []);
    return Array.isArray(list) ? list.filter((reward) => reward && reward.id && reward.label) : [];
  }

  render() {
    this._applyHostClass('block w-full');
    const title = this.getAttribute('title') || 'Season pass';
    const subtitle = this.getAttribute('subtitle') || '';
    const progress = numberAttr(this, 'progress') ?? 0;
    const target = Math.max(1, numberAttr(this, 'target') ?? 1);
    const claimLabel = this.getAttribute('claim-label') || 'Claim';
    const claimedLabel = this.getAttribute('claimed-label') || 'Claimed';
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';
    const pct = Math.max(0, Math.min(100, Math.round((progress / target) * 100)));
    const remaining = Math.max(0, target - progress);
    const rewards = this.rewards.slice().sort((a, b) => a.threshold - b.threshold);

    const items = rewards
      .map((reward) => {
        const claimed = Boolean(reward.claimed);
        const unlocked = progress >= Number(reward.threshold || 0);
        const state = claimed ? 'claimed' : unlocked ? 'unlocked' : 'locked';
        return `<li data-reward-item="${escapeAttribute(reward.id)}" data-reward-state="${state}" class="flex items-center gap-2.5 rounded-xl px-1.5 py-2 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900">
          <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            claimed
              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
              : unlocked
                ? 'bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300'
                : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500'
          }">${
            claimed
              ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m5 12 4 4L19 6" stroke-linecap="round" stroke-linejoin="round" /></svg>'
              : unlocked
                ? '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" stroke-linejoin="round" /></svg>'
                : '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>'
          }</span>
          <button type="button" data-reward-name class="min-w-0 flex-1 text-left">
            <span class="block truncate text-[12px] font-medium ${
              unlocked ? 'text-zinc-800 dark:text-zinc-100' : 'text-zinc-400 dark:text-zinc-500'
            }">${escapeAttribute(reward.label)}</span>
            <span class="mt-0.5 block truncate text-[10px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(
              reward.description || `${formatInt(reward.threshold)} XP`
            )}</span>
          </button>
          ${
            claimed
              ? `<span data-reward-claimed class="shrink-0 text-[10px] font-semibold text-emerald-500 dark:text-emerald-400">${escapeAttribute(
                  claimedLabel
                )}</span>`
              : unlocked
                ? `<button type="button" data-reward-claim="${escapeAttribute(
                    reward.id
                  )}" class="shrink-0 rounded-full bg-violet-600 px-2.5 py-1 text-[10px] font-semibold text-white transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950">${escapeAttribute(
                    claimLabel
                  )}</button>`
                : `<span data-reward-threshold class="shrink-0 text-[10px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">${formatInt(
                    reward.threshold
                  )} XP</span>`
          }
        </li>`;
      })
      .join('');

    this.innerHTML = `<div data-reward-track class="rounded-2xl border border-zinc-200 ${surface} p-4 dark:border-zinc-800">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 data-reward-title class="text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">${escapeAttribute(
            title
          )}</h3>
          ${subtitle ? `<p class="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">${escapeAttribute(subtitle)}</p>` : ''}
        </div>
        <span data-reward-progress-label class="shrink-0 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-violet-600 dark:bg-violet-950/50 dark:text-violet-300">${formatInt(
          progress
        )} / ${formatInt(target)} XP</span>
      </div>

      <div class="mt-3">
        <div data-reward-bar role="progressbar" aria-valuemin="0" aria-valuemax="${target}" aria-valuenow="${Math.min(
          progress,
          target
        )}" aria-label="${escapeAttribute(title)} progress" class="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
          <span class="block h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-[width] duration-300" style="width:${pct}%"></span>
        </div>
        <div class="mt-1 flex justify-between text-[9px] font-medium tabular-nums text-zinc-400 dark:text-zinc-500">
          <span>${pct}% complete</span>
          <span>${formatInt(remaining)} XP to go</span>
        </div>
      </div>

      <ol data-reward-list class="mt-3 space-y-1">${items}</ol>
    </div>`;

    this.querySelectorAll('[data-reward-name]').forEach((button) => {
      button.addEventListener('click', () => {
        const item = button.closest('[data-reward-item]');
        const id = item ? item.getAttribute('data-reward-item') : '';
        const reward = rewards.find((entry) => String(entry.id) === id);
        if (reward) this.dispatchEvent(new CustomEvent('select', { detail: { reward }, bubbles: true }));
      });
    });

    this.querySelectorAll('[data-reward-claim]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.getAttribute('data-reward-claim') || '';
        const reward = rewards.find((entry) => String(entry.id) === id);
        if (reward) this.dispatchEvent(new CustomEvent('claim', { detail: { reward }, bubbles: true }));
      });
    });
  }
}

if (!customElements.get('reward-track')) {
  customElements.define('reward-track', RewardTrackElement);
}