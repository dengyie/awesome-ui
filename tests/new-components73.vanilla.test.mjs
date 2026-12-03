/**
 * v3.19.0 batch — vanilla behavior tests (jsdom)
 * AffordabilityCalculator / TokenSwapPanel / SwipeDeck /
 * LeagueLeaderboard / RewardTrack / LiveScoreboard.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const uiIconSource = readFileSync(join(root, 'vanilla/UiIcon.js'), 'utf8')
  .replace(/^export default uiIcon;\s*$/m, '')
  .replace(/^export function uiIcon/m, 'function uiIcon');

// UiIcon.js already declares escapeAttribute in the same scope, so drop the component copy.
const stripComponent = (file, className) =>
  readFileSync(join(root, 'vanilla', file), 'utf8')
    .replace(/^import uiIcon from ['"].\/UiIcon.js['"];\s*$/m, '')
    .replace(/^const escapeAttribute = [\s\S]*?;\r?\n/m, '')
    .replace(new RegExp(`^export default ${className};\\s*$`, 'm'), '')
    .replace(new RegExp(`^export class ${className}`, 'm'), `class ${className}`);

function mount(source, className, tag, attrs = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>', {
    url: 'https://localhost/',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const factory = new Function(
    'customElements',
    'HTMLElement',
    'CustomEvent',
    'document',
    `${uiIconSource}\n${source}\nreturn ${className};`
  );
  const Klass = factory(window.customElements, window.HTMLElement, window.CustomEvent, window.document);
  if (!window.customElements.get(tag)) {
    window.customElements.define(tag, Klass);
  }
  const el = new Klass();
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  window.document.body.appendChild(el);
  const events = [];
  el.dispatchEvent = ((orig) => (evt) => {
    events.push(evt);
    return orig.call(el, evt);
  })(el.dispatchEvent.bind(el));
  return { el, events, window };
}

const click = (el, node) =>
  node.dispatchEvent(new el.ownerDocument.defaultView.MouseEvent('click', { bubbles: true }));

test('vanilla — AffordabilityCalculator recomputes on input and emits change', () => {
  const { el, events, window } = mount(
    stripComponent('AffordabilityCalculator.js', 'AffordabilityCalculatorElement'),
    'AffordabilityCalculatorElement',
    'affordability-calculator',
    { 'down-payment': '100000' }
  );

  assert.ok(el.querySelector('[data-affordability]'));
  assert.equal(el.querySelectorAll('[data-affordability-row]').length, 4);
  assert.match(el.querySelector('[data-affordability-row="down-percent"] dd').textContent, /\$100,000 · 1[0-9]%/);

  const input = el.querySelector('[data-affordability-input]');
  input.value = '200000';
  input.dispatchEvent(new window.Event('input', { bubbles: true }));

  assert.match(el.querySelector('[data-affordability-row="down-percent"] dd').textContent, /\$200,000 · 2[0-9]%/);
  const change = events.find((event) => event.type === 'change');
  assert.ok(change);
  assert.equal(change.detail.downPayment, 200000);
  assert.equal(change.detail.estimate.maxPayment, 3100);

  click(el, el.querySelector('[data-affordability-primary]'));
  assert.ok(events.some((event) => event.type === 'primary'));
});

test('vanilla — TokenSwapPanel converts, flips and emits submit with sources', () => {
  const { el, events } = mount(
    stripComponent('TokenSwapPanel.js', 'TokenSwapPanelElement'),
    'TokenSwapPanelElement',
    'token-swap-panel',
    {
      'from-amount': '1',
      sources: JSON.stringify([
        { id: 'spot', label: 'Spot', checked: true },
        { id: 'funding', label: 'Funding' },
      ]),
    }
  );

  assert.equal(el.querySelector('[data-swap-output]').textContent.trim(), '3,242.2545');
  assert.match(el.querySelector('[data-swap-fee]').textContent, /3\.2455 USDC/);
  assert.match(el.querySelector('[data-swap-rate]').textContent, /1 ETH = 3,245\.5 USDC/);

  click(el, el.querySelector('[data-swap-submit]'));
  const submit = events.find((event) => event.type === 'submit');
  assert.ok(submit);
  assert.equal(submit.detail.fromAmount, 1);
  assert.ok(Math.abs(submit.detail.toAmount - 3242.2545) < 1e-6);

  click(el, el.querySelector('[data-swap-source="funding"]'));
  const toggle = events.find((event) => event.type === 'source-change');
  assert.ok(toggle);
  assert.equal(toggle.detail.id, 'funding');
  assert.equal(toggle.detail.checked, true);
  assert.match(el.querySelector('[data-swap-source="funding"]').getAttribute('aria-pressed'), /true/);

  click(el, el.querySelector('[data-swap-flip]'));
  assert.ok(events.some((event) => event.type === 'swap'));
});

test('vanilla — SwipeDeck advances through cards and lands on the empty state', () => {
  const cards = [
    { id: 'a', name: 'Ava', age: 27, verified: true },
    { id: 'b', name: 'Ben', age: 30 },
  ];
  const { el, events } = mount(
    stripComponent('SwipeDeck.js', 'SwipeDeckElement'),
    'SwipeDeckElement',
    'swipe-deck',
    { cards: JSON.stringify(cards) }
  );

  assert.equal(el.querySelector('[data-swipe-card]').getAttribute('data-swipe-card'), 'a');
  assert.match(el.querySelector('[data-swipe-counter]').textContent, /1 \/ 2/);

  click(el, el.querySelector('[data-swipe-action="like"]'));
  assert.equal(events.find((event) => event.type === 'action').detail.action, 'like');
  assert.equal(events.find((event) => event.type === 'swipe').detail.direction, 'right');
  assert.equal(events.find((event) => event.type === 'index-change').detail.index, 1);
  assert.equal(el.querySelector('[data-swipe-card]').getAttribute('data-swipe-card'), 'b');

  click(el, el.querySelector('[data-swipe-action="pass"]'));
  assert.ok(el.querySelector('[data-swipe-empty]'));
  assert.equal(events.filter((event) => event.type === 'index-change').pop().detail.index, 2);
});

test('vanilla — LeagueLeaderboard emits select with the clicked row', () => {
  const rows = [
    { id: 'a', name: 'Mina', points: 412 },
    { id: 'b', name: 'You', points: 388, you: true },
    { id: 'c', name: 'Owen', points: 301 },
  ];
  const { el, events } = mount(
    stripComponent('LeagueLeaderboard.js', 'LeagueLeaderboardElement'),
    'LeagueLeaderboardElement',
    'league-leaderboard',
    { rows: JSON.stringify(rows), 'promotion-count': '1' }
  );

  assert.equal(el.querySelectorAll('[data-league-row]').length, 3);
  assert.ok(el.querySelector('[data-league-you]'));
  assert.equal(el.querySelectorAll('[data-league-zone="promote"]').length, 1);

  click(el, el.querySelector('[data-league-row="a"] [data-league-name]'));
  const select = events.find((event) => event.type === 'select');
  assert.ok(select);
  assert.equal(select.detail.row.id, 'a');
  assert.equal(select.detail.row.points, 412);
});

test('vanilla — RewardTrack gates claims by threshold and emits claim', () => {
  const { el, events } = mount(
    stripComponent('RewardTrack.js', 'RewardTrackElement'),
    'RewardTrackElement',
    'reward-track',
    {
      progress: '7',
      target: '14',
      rewards: JSON.stringify([
        { id: 'r1', label: 'Chest', threshold: 5 },
        { id: 'r2', label: 'Freeze', threshold: 10 },
      ]),
    }
  );

  assert.match(el.querySelector('[data-reward-progress-label]').textContent, /7 \/ 14 XP/);
  assert.equal(el.querySelector('[data-reward-item="r1"]').getAttribute('data-reward-state'), 'unlocked');
  assert.equal(el.querySelector('[data-reward-item="r2"]').getAttribute('data-reward-state'), 'locked');
  assert.equal(el.querySelectorAll('[data-reward-claim]').length, 1);

  click(el, el.querySelector('[data-reward-claim="r1"]'));
  const claim = events.find((event) => event.type === 'claim');
  assert.ok(claim);
  assert.equal(claim.detail.reward.id, 'r1');
});

test('vanilla — LiveScoreboard renders the score and emits event clicks', () => {
  const { el, events } = mount(
    stripComponent('LiveScoreboard.js', 'LiveScoreboardElement'),
    'LiveScoreboardElement',
    'live-scoreboard',
    {
      home: JSON.stringify({ name: 'Arsenal', short: 'ARS' }),
      away: JSON.stringify({ name: 'Chelsea', short: 'CHE' }),
      'home-score': '2',
      'away-score': '0',
      clock: '77:56',
      competition: 'Premier League',
      events: JSON.stringify([{ id: 'e1', minute: "23'", text: 'Saka scores', team: 'home' }]),
    }
  );

  assert.match(el.querySelector('[data-score-line]').textContent, /2\s*–\s*0/);
  assert.match(el.querySelector('[data-score-clock]').textContent, /77:56/);
  assert.equal(el.querySelectorAll('[data-score-event]').length, 1);

  click(el, el.querySelector('[data-score-event="e1"]'));
  const hit = events.find((event) => event.type === 'event-click');
  assert.ok(hit);
  assert.equal(hit.detail.event.id, 'e1');
  assert.equal(hit.detail.event.team, 'home');
});