/**
 * v3.19.0 batch — Vue SSR regression tests
 * AffordabilityCalculator, TokenSwapPanel, SwipeDeck,
 * LeagueLeaderboard, RewardTrack, LiveScoreboard.
 * Interactive behavior is covered by the vanilla jsdom suite.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, compileScript, compileTemplate } from '@vue/compiler-sfc';
import { renderToString } from '@vue/server-renderer';
import ts from 'typescript';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const require = createRequire(import.meta.url);
const vueModule = require('vue');

const compileChildSfc = (file) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n73-child' });
  const template = compileTemplate({
    id: 'n73-child',
    filename: file,
    source: descriptor.template.content,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.equal(template.errors.length, 0, `template errors in ${file}`);
  const cjs = ts.transpileModule(script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText.replace(/^export\s+\{[^}]*\};?\s*$/gm, '');
  const templateCode = template.code
    .replace(/^import\s*{([^}]*)}\s*from\s*["']vue["'];?/m, (_, bindings) => {
      const destructuring = bindings.replace(/\s*(\w+)\s+as\s+(\w+)\s*/g, ' $1: $2 ');
      return `const {${destructuring}} = vueMod;`;
    })
    .replace(/^export function render\(/m, 'function render(');
  const factory = new Function('vueMod', 'exports', `
    const require = (name) => (name === 'vue' ? vueMod : null);
    ${cjs}
    ${templateCode}
    return { default: exports.default, render };
  `);
  const childExports = {};
  const { default: child, render: childRender } = factory(vueModule, childExports);
  child.render = childRender;
  return child;
};

const UiIconComponent = compileChildSfc('UiIcon.vue');

const renderSfc = async (file, props) => {
  const source = readFileSync(join(root, 'vue', file), 'utf8');
  const { descriptor, errors } = parse(source, { filename: file });
  assert.equal(errors.length, 0, `SFC parse errors in ${file}`);
  const script = compileScript(descriptor, { id: 'n73' });
  const template = compileTemplate({
    id: 'n73',
    filename: file,
    source: descriptor.template.content,
    compilerOptions: { bindingMetadata: script.bindings },
  });
  assert.equal(template.errors.length, 0, `template errors in ${file}`);

  const cjs = ts.transpileModule(script.content, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText.replace(/^export\s+\{[^}]*\};?\s*$/gm, '');
  const templateCode = template.code
    .replace(/^import\s*{([^}]*)}\s*from\s*["']vue["'];?/m, (_, bindings) => {
      const destructuring = bindings.replace(/\s*(\w+)\s+as\s+(\w+)/g, ' $1: $2 ');
      return `const {${destructuring}} = vueMod;`;
    })
    .replace(/^export function render\(/m, 'function render(');

  const factory = new Function('vueMod', 'exports', 'uiIconComponent', `
    const require = (name) => (name === 'vue' ? vueMod : name.endsWith('UiIcon.vue') ? { default: uiIconComponent } : null);
    ${cjs}
    ${templateCode}
    return { default: exports.default, render };
  `);
  const exportsShim = {};
  const { default: component, render } = factory(vueModule, exportsShim, UiIconComponent);
  component.render = render;

  const app = vueModule.createSSRApp(component, props);
  return renderToString(app);
};

test('vue — AffordabilityCalculator renders the estimate rows and formatted input', async () => {
  const markup = await renderSfc('AffordabilityCalculator.vue', {});

  assert.match(markup, /data-affordability/);
  assert.match(markup, /Home affordability/);
  assert.match(markup, /value="100,000"/);
  assert.equal((markup.match(/data-affordability-row=/g) || []).length, 4);
  assert.match(markup, /data-affordability-row="max-payment"[\s\S]*?\$3,100\/mo/);
  assert.match(markup, /data-affordability-row="down-percent"[\s\S]*?\$100,000 · 1[0-9]%/);
  assert.match(markup, /Get pre-qualified/);
  assert.match(markup, /36% DTI/);
  assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('vue — TokenSwapPanel converts the amount and shows fee/source state', async () => {
  const markup = await renderSfc('TokenSwapPanel.vue', {
    fromAmount: 1,
    balance: 4.2,
    sources: [
      { id: 'spot', label: 'Spot', checked: true },
      { id: 'funding', label: 'Funding' },
    ],
  });

  assert.match(markup, /data-token-swap/);
  assert.match(markup, /data-swap-output[^>]*>3,242\.2545</);
  assert.match(markup, /data-swap-fee[^>]*>3\.2455 USDC</);
  assert.match(markup, /1 ETH = 3,245\.5 USDC/);
  assert.match(markup, /Balance 4\.2 ETH/);
  assert.equal((markup.match(/data-swap-token=/g) || []).length, 2);
  assert.match(markup, /data-swap-source="spot"[^>]*aria-pressed="true"/);
  assert.match(markup, /data-swap-source="funding"[^>]*aria-pressed="false"/);
  assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('vue — SwipeDeck renders the top card, progress and exhaustion state', async () => {
  const cards = [
    { id: 'a', name: 'Ava', age: 27, image: 'https://cdn.test/a.jpg', verified: true, meta: ['Art'] },
    { id: 'b', name: 'Ben', age: 30 },
    { id: 'c', name: 'Cleo', age: 25 },
  ];
  const markup = await renderSfc('SwipeDeck.vue', { cards });

  assert.match(markup, /data-swipe-deck/);
  assert.match(markup, /data-swipe-card="a"/);
  assert.match(markup, /data-swipe-card-behind/);
  assert.match(markup, /Verified/);
  assert.equal((markup.match(/data-swipe-action=/g) || []).length, 3);
  assert.match(markup, /1 \/ 3/);

  const last = await renderSfc('SwipeDeck.vue', { cards, index: 2 });
  assert.match(last, /data-swipe-card="c"/);
  assert.doesNotMatch(last, /data-swipe-card-behind/);

  const empty = await renderSfc('SwipeDeck.vue', { cards: [] });
  assert.match(empty, /data-swipe-empty/);
  assert.match(empty, /all caught up/);
});

test('vue — LeagueLeaderboard separates promotion, demotion and the current user', async () => {
  const markup = await renderSfc('LeagueLeaderboard.vue', {
    rows: [
      { id: 'a', name: 'Mina', points: 412 },
      { id: 'b', name: 'You', points: 388, you: true },
      { id: 'c', name: 'Owen', points: 301 },
      { id: 'd', name: 'Priya', points: 244 },
    ],
    promotionCount: 2,
    demotionCount: 1,
    qualifierText: 'Top 2 advance to the Emerald league.',
  });

  assert.match(markup, /data-league-leaderboard/);
  assert.match(markup, /Top 2 advance/);
  assert.equal((markup.match(/data-league-row=/g) || []).length, 4);
  assert.equal((markup.match(/data-league-zone="promote"/g) || []).length, 2);
  assert.equal((markup.match(/data-league-zone="demote"/g) || []).length, 1);
  assert.match(markup, /data-league-you/);
  assert.match(markup, /388 XP/);
  assert.match(markup, /data-league-legend/);
});

test('vue — RewardTrack distinguishes claimed, claimable and locked rewards', async () => {
  const markup = await renderSfc('RewardTrack.vue', {
    progress: 7,
    target: 14,
    rewards: [
      { id: 'r1', label: 'Milestone chest', threshold: 5 },
      { id: 'r2', label: 'Streak freeze', threshold: 10 },
      { id: 'r3', label: 'VIP status', threshold: 12, claimed: true },
    ],
  });

  assert.match(markup, /data-reward-track/);
  assert.match(markup, /7 \/ 14 XP/);
  assert.match(markup, /50% complete/);
  assert.match(markup, /data-reward-state="unlocked"/);
  assert.match(markup, /data-reward-state="locked"/);
  assert.match(markup, /data-reward-state="claimed"/);
  assert.equal((markup.match(/data-reward-claim=/g) || []).length, 1);
  assert.match(markup, /data-reward-claim="r1"/);
  assert.match(markup, /aria-valuenow="7"/);
});

test('vue — LiveScoreboard renders score, clock, feed and scheduled fallback', async () => {
  const markup = await renderSfc('LiveScoreboard.vue', {
    home: { name: 'Arsenal', short: 'ARS', color: '#ef0107' },
    away: { name: 'Chelsea', short: 'CHE' },
    homeScore: 2,
    awayScore: 0,
    clock: '77:56',
    period: '2nd half',
    competition: 'Premier League',
    venue: 'Emirates Stadium',
    events: [
      { id: 'e1', minute: "23'", text: 'Saka opens the scoring', team: 'home' },
      { id: 'e2', minute: "45+2'", text: 'Yellow card, Chelsea', team: 'away' },
    ],
  });

  assert.match(markup, /data-live-scoreboard/);
  assert.match(markup, /data-score-status="live"/);
  assert.match(markup, />\s*Live</);
  assert.match(markup, /Premier League/);
  assert.match(markup, /2<!--[\s\S]*?-->–<!--[\s\S]*?-->0|>2<span[^>]*>–<\/span>0</);
  assert.match(markup, /77:56 · 2nd half/);
  assert.equal((markup.match(/data-score-event=/g) || []).length, 2);
  assert.match(markup, /Emirates Stadium/);

  const idle = await renderSfc('LiveScoreboard.vue', {
    home: { name: 'Home' },
    away: { name: 'Away' },
    homeScore: 0,
    awayScore: 0,
    status: 'scheduled',
  });
  assert.match(idle, /data-score-empty/);
  assert.match(idle, /Scheduled/);
  assert.doesNotMatch(idle, /data-score-clock/);
});