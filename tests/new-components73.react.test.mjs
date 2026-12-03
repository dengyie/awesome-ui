/**
 * v3.19.0 batch — React SSR smoke tests
 * AffordabilityCalculator, TokenSwapPanel, SwipeDeck,
 * LeagueLeaderboard, RewardTrack, LiveScoreboard.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const cacheDir = join(here, 'node_modules', '.cache-components');
mkdirSync(cacheDir, { recursive: true });

const transpile = (file) => {
  const source = readFileSync(join(root, 'react', file), 'utf8');
  return ts
    .transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.React,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/from ["']\.\/UiIcon["']/g, 'from "./UiIcon.mjs"');
};

writeFileSync(join(cacheDir, 'UiIcon.mjs'), transpile('UiIcon.tsx'));

const load = async (file) => {
  const target = join(cacheDir, file.replace(/\.tsx$/, '.n73.mjs'));
  writeFileSync(target, transpile(file));
  return import(pathToFileURL(target).href);
};

const h = React.createElement;
const html = (el) => renderToStaticMarkup(el);

test('react — AffordabilityCalculator renders DTI rows and a live down-payment share', async () => {
  const { AffordabilityCalculator, computeAffordability } = await load('AffordabilityCalculator.tsx');
  const markup = html(h(AffordabilityCalculator, {}));

  assert.match(markup, /data-affordability/);
  assert.match(markup, /Home affordability/);
  assert.match(markup, /data-affordability-input/);
  assert.equal((markup.match(/data-affordability-row=/g) || []).length, 4);
  assert.match(markup, /data-affordability-row="max-home-price"[\s\S]*?\$590,\d{3}/);
  assert.match(markup, /data-affordability-row="max-payment"[\s\S]*?\$3,100\/mo/);
  assert.match(markup, /data-affordability-row="down-percent"[\s\S]*?\$100,000 · 1[0-9]%/);
  assert.match(markup, /data-affordability-primary/);
  assert.match(markup, /Get pre-qualified/);
  assert.match(markup, /data-affordability-secondary/);
  assert.match(markup, /36% DTI/);

  const estimate = computeAffordability({
    downPayment: 200000,
    annualIncome: 120000,
    monthlyDebt: 500,
    interestRate: 6.5,
    termYears: 30,
    dtiRatio: 0.36,
  });
  assert.equal(estimate.maxPayment, 3100);
  assert.ok(estimate.loanAmount > 480000 && estimate.loanAmount < 500000);
  assert.equal(estimate.downPercent, Math.round((200000 / estimate.maxHomePrice) * 100));
  assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('react — TokenSwapPanel converts at the quoted rate and lists fee rows', async () => {
  const { TokenSwapPanel } = await load('TokenSwapPanel.tsx');
  const markup = html(
    h(TokenSwapPanel, {
      fromAmount: 1,
      balance: 4.2,
      sources: [
        { id: 'spot', label: 'Spot', checked: true },
        { id: 'funding', label: 'Funding' },
      ],
    })
  );

  assert.match(markup, /data-token-swap/);
  assert.match(markup, /data-swap-output[^>]*>3,242\.2545</);
  assert.match(markup, /data-swap-fee[^>]*>3\.2455 USDC</);
  assert.match(markup, /1 ETH = 3,245\.5 USDC/);
  assert.match(markup, /Balance 4\.2 ETH/);
  assert.equal((markup.match(/data-swap-token=/g) || []).length, 2);
  assert.match(markup, /data-swap-source="spot"[^>]*aria-pressed="true"/);
  assert.match(markup, /data-swap-source="funding"[^>]*aria-pressed="false"/);
  assert.match(markup, /data-swap-submit/);
  assert.match(markup, /data-swap-flip/);
  assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('react — SwipeDeck stacks the next card, counts progress and handles exhaustion', async () => {
  const { SwipeDeck } = await load('SwipeDeck.tsx');
  const cards = [
    { id: 'a', name: 'Ava', age: 27, image: 'https://cdn.test/a.jpg', verified: true, meta: ['Art', 'Cafes'] },
    { id: 'b', name: 'Ben', age: 30 },
    { id: 'c', name: 'Cleo', age: 25 },
  ];
  const markup = html(h(SwipeDeck, { cards }));

  assert.match(markup, /data-swipe-deck/);
  assert.match(markup, /data-swipe-card="a"/);
  assert.match(markup, /data-swipe-card-behind/);
  assert.match(markup, /data-swipe-name[^>]*>Ava/);
  assert.match(markup, /Verified/);
  assert.equal((markup.match(/data-swipe-action=/g) || []).length, 3);
  assert.match(markup, /data-swipe-counter[^>]*>1 \/ 3</);

  const last = html(h(SwipeDeck, { cards, index: 2 }));
  assert.match(last, /data-swipe-card="c"/);
  assert.doesNotMatch(last, /data-swipe-card-behind/);

  const empty = html(h(SwipeDeck, { cards: [] }));
  assert.match(empty, /data-swipe-empty/);
  assert.match(empty, /all caught up/);
});

test('react — LeagueLeaderboard marks promotion/demotion zones and the current user', async () => {
  const { LeagueLeaderboard } = await load('LeagueLeaderboard.tsx');
  const markup = html(
    h(LeagueLeaderboard, {
      rows: [
        { id: 'a', name: 'Mina', points: 412 },
        { id: 'b', name: 'You', points: 388, you: true },
        { id: 'c', name: 'Owen', points: 301 },
        { id: 'd', name: 'Priya', points: 244 },
      ],
      promotionCount: 2,
      demotionCount: 1,
      qualifierText: 'Top 2 advance to the Emerald league.',
    })
  );

  assert.match(markup, /data-league-leaderboard/);
  assert.match(markup, /Top 2 advance/);
  assert.equal((markup.match(/data-league-row=/g) || []).length, 4);
  assert.equal((markup.match(/data-league-zone="promote"/g) || []).length, 2);
  assert.equal((markup.match(/data-league-zone="demote"/g) || []).length, 1);
  assert.match(markup, /data-league-you/);
  assert.match(markup, /388 XP/);
  assert.match(markup, /data-league-legend/);
});

test('react — RewardTrack splits claimed, claimable and locked milestones', async () => {
  const { RewardTrack } = await load('RewardTrack.tsx');
  const markup = html(
    h(RewardTrack, {
      progress: 7,
      target: 14,
      rewards: [
        { id: 'r1', label: 'Milestone chest', threshold: 5 },
        { id: 'r2', label: 'Streak freeze', threshold: 10 },
        { id: 'r3', label: 'VIP status', threshold: 12, claimed: true },
      ],
    })
  );

  assert.match(markup, /data-reward-track/);
  assert.match(markup, /7 \/ 14 XP/);
  assert.match(markup, /50% complete/);
  assert.match(markup, /data-reward-state="unlocked"/);
  assert.match(markup, /data-reward-state="locked"/);
  assert.match(markup, /data-reward-state="claimed"/);
  assert.equal((markup.match(/data-reward-claim=/g) || []).length, 1);
  assert.match(markup, /data-reward-claim="r1"/);
  assert.match(markup, /data-reward-threshold[^>]*>10 XP</);
  assert.match(markup, /Claimed/);
  assert.match(markup, /aria-valuenow="7"/);
});

test('react — LiveScoreboard shows the score, clock, status and play-by-play', async () => {
  const { LiveScoreboard } = await load('LiveScoreboard.tsx');
  const markup = html(
    h(LiveScoreboard, {
      home: { name: 'Arsenal', short: 'ARS', color: '#ef0107' },
      away: { name: 'Chelsea', short: 'CHE' },
      homeScore: 2,
      awayScore: 0,
      clock: "77:56",
      period: '2nd half',
      competition: 'Premier League',
      venue: 'Emirates Stadium',
      events: [
        { id: 'e1', minute: "23'", text: 'Saka opens the scoring', team: 'home' },
        { id: 'e2', minute: "45+2'", text: 'Yellow card, Chelsea', team: 'away' },
      ],
    })
  );

  assert.match(markup, /data-live-scoreboard/);
  assert.match(markup, /data-score-status="live"/);
  assert.match(markup, />Live</);
  assert.match(markup, /Premier League/);
  assert.match(markup, /data-score-line[^>]*>2<span[^>]*>–<\/span>0</);
  assert.match(markup, /77:56 · 2nd half/);
  assert.equal((markup.match(/data-score-event=/g) || []).length, 2);
  assert.match(markup, /data-score-minute[^>]*>23/);
  assert.match(markup, /Emirates Stadium/);

  const idle = html(
    h(LiveScoreboard, {
      home: { name: 'Home' },
      away: { name: 'Away' },
      homeScore: 0,
      awayScore: 0,
      status: 'scheduled',
    })
  );
  assert.match(idle, /data-score-empty/);
  assert.match(idle, /Scheduled/);
  assert.doesNotMatch(idle, /data-score-clock/);
});