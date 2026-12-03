/**
 * LiveScoreboard - Vanilla Web Component
 * Usage: <live-scoreboard home='{"name":"Arsenal"}' away='{"name":"Chelsea"}' home-score="2" away-score="0"></live-scoreboard>
 * Attributes: home (JSON), away (JSON), home-score, away-score, clock, period, status,
 *   competition, events (JSON), venue, empty-text, surface-class
 * Events: event-click {event}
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

const STATUS_META = {
  live: {
    label: 'Live',
    pill: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    dot: 'bg-rose-500',
    pulse: true,
  },
  paused: {
    label: 'Half-time',
    pill: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    dot: 'bg-amber-500',
    pulse: false,
  },
  final: {
    label: 'Final',
    pill: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300',
    dot: 'bg-zinc-400',
    pulse: false,
  },
  scheduled: {
    label: 'Scheduled',
    pill: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300',
    dot: 'bg-blue-500',
    pulse: false,
  },
};

const teamInitials = (team) =>
  team.short ||
  String(team.name || '')
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 3)
    .toUpperCase();

export class LiveScoreboardElement extends HTMLElement {
  static get observedAttributes() {
    return [
      'home',
      'away',
      'home-score',
      'away-score',
      'clock',
      'period',
      'status',
      'competition',
      'events',
      'venue',
      'empty-text',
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

  get home() {
    const team = parseJson(this.getAttribute('home'), null);
    return team && team.name ? team : { name: 'Home' };
  }

  get away() {
    const team = parseJson(this.getAttribute('away'), null);
    return team && team.name ? team : { name: 'Away' };
  }

  get events() {
    const list = parseJson(this.getAttribute('events'), []);
    return Array.isArray(list) ? list.filter((item) => item && item.id) : [];
  }

  render() {
    this._applyHostClass('block w-full');
    const home = this.home;
    const away = this.away;
    const homeScore = numberAttr(this, 'home-score') ?? 0;
    const awayScore = numberAttr(this, 'away-score') ?? 0;
    const clock = this.getAttribute('clock') || '';
    const period = this.getAttribute('period') || '';
    const status = STATUS_META[this.getAttribute('status')] ? this.getAttribute('status') : 'live';
    const meta = STATUS_META[status];
    const competition = this.getAttribute('competition') || 'Match centre';
    const venue = this.getAttribute('venue') || '';
    const emptyText = this.getAttribute('empty-text') || 'No match events yet.';
    const surface = this.getAttribute('surface-class') || 'bg-white dark:bg-zinc-950';
    const events = this.events;
    const clockLine = [clock, period].filter(Boolean).join(' · ');

    const badge = (team, fallbackColor, align) => `<div class="flex min-w-0 flex-1 flex-col items-center gap-1.5 ${
      align === 'right' ? 'sm:items-end' : 'sm:items-start'
    }">
      <span aria-hidden="true" class="flex h-11 w-11 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-sm" style="background-color:${escapeAttribute(
        team.color || fallbackColor
      )}">${escapeAttribute(teamInitials(team))}</span>
      <span class="max-w-full truncate text-center text-[12px] font-semibold text-zinc-800 dark:text-zinc-100 ${
        align === 'right' ? 'sm:text-right' : 'sm:text-left'
      }">${escapeAttribute(team.name)}</span>
    </div>`;

    const eventsHtml = events.length
      ? `<ol data-score-events class="max-h-52 overflow-y-auto px-2 py-2">${events
          .map((item) => {
            const tone =
              item.team === 'home' ? 'bg-blue-500' : item.team === 'away' ? 'bg-rose-500' : 'bg-zinc-300 dark:bg-zinc-600';
            return `<li><button type="button" data-score-event="${escapeAttribute(
              item.id
            )}" class="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900">
              <span data-score-minute class="w-9 shrink-0 pt-0.5 text-right text-[10px] font-semibold tabular-nums text-zinc-400 dark:text-zinc-500">${escapeAttribute(
                item.minute || ''
              )}</span>
              <span aria-hidden="true" class="mt-1 h-2 w-2 shrink-0 rounded-full ${tone}"></span>
              <span class="min-w-0 flex-1 text-[11px] leading-4 text-zinc-600 dark:text-zinc-300">${escapeAttribute(
                item.text || ''
              )}</span>
            </button></li>`;
          })
          .join('')}</ol>`
      : `<p data-score-empty class="px-4 py-4 text-[11px] text-zinc-400 dark:text-zinc-500">${escapeAttribute(emptyText)}</p>`;

    this.innerHTML = `<div data-live-scoreboard class="overflow-hidden rounded-2xl border border-zinc-200 ${surface} dark:border-zinc-800" data-score-status="${status}">
      <header class="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
        <span data-score-competition class="truncate text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">${escapeAttribute(
          competition
        )}</span>
        <span data-score-status class="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
          meta.pill
        }"><span aria-hidden="true" class="h-1.5 w-1.5 rounded-full ${meta.dot} ${meta.pulse ? 'animate-pulse' : ''}"></span>${
          meta.label
        }</span>
      </header>

      <div data-score-board class="flex items-center gap-3 px-4 py-4">
        ${badge(home, '#2563eb', 'left')}
        <div class="shrink-0 text-center">
          <p data-score-line class="text-4xl font-bold leading-none tracking-tight tabular-nums text-zinc-900 dark:text-zinc-50">${homeScore}<span class="mx-1.5 text-zinc-300 dark:text-zinc-600">–</span>${awayScore}</p>
          ${clockLine ? `<p data-score-clock class="mt-1.5 text-[11px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">${escapeAttribute(clockLine)}</p>` : ''}
        </div>
        ${badge(away, '#e11d48', 'right')}
      </div>

      <div class="border-t border-zinc-100 dark:border-zinc-800">
        <div class="flex items-center gap-1.5 px-4 pt-2.5">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="text-zinc-400" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" /></svg>
          <span class="text-[10px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">Match feed</span>
        </div>
        ${eventsHtml}
      </div>

      ${
        venue
          ? `<footer data-score-venue class="border-t border-zinc-100 px-4 py-2 text-[10px] text-zinc-400 dark:border-zinc-800 dark:text-zinc-500">${escapeAttribute(
              venue
            )}</footer>`
          : ''
      }
    </div>`;

    this.querySelectorAll('[data-score-event]').forEach((button) => {
      button.addEventListener('click', () => {
        const id = button.getAttribute('data-score-event');
        const item = events.find((entry) => String(entry.id) === id);
        if (item) this.dispatchEvent(new CustomEvent('event-click', { detail: { event: item }, bubbles: true }));
      });
    });
  }
}

if (!customElements.get('live-scoreboard')) {
  customElements.define('live-scoreboard', LiveScoreboardElement);
}