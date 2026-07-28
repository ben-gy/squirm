// SPDX-License-Identifier: AGPL-3.0-or-later
// Balance sim (principle #18, adapted for a hidden-info bluffing game). BUILT FIRST.
// A bluffer has no seat-shared board or snowball, so the framing is:
//   (a) seat fairness — first-giver / seat order must not decide who loses;
//   (b) no rote script dominates — if "always believe / doubt / peek" wins, the
//       bluff is fake; the balanced reader must beat them;
//   (c) no critter is a death sentence — losses spread across types;
//   (d) every game terminates (structural: hands only shrink) and isn't a blowout.
import { describe, it, expect } from 'vitest';
import { MODES } from '../src/modes';
import { BALANCED, type BotProfile } from '../src/bot';
import { deckCopies } from '../src/game';
import { playGame, idx } from './helpers/sim';

const bal = (i: number): BotProfile => ({ id: `p${i}`, name: `B${i}`, ...BALANCED });
const rote = (i: number, forceReceive: BotProfile['forceReceive']): BotProfile => ({
  id: `p${i}`,
  name: `R${i}`,
  ...BALANCED,
  forceReceive,
});

interface Tally {
  win: number[];
  loss: number[];
  /** Losses by the TRUE kill type, read from the eliminate event (never a tie-break guess). */
  byType: Record<string, number>;
  /** Losses that were a run-out-of-cards forfeit, not a threshold pile. */
  forfeits: number;
  plies: number[];
  maxSteps: number;
  n: number;
}

function run(modeId: string, profilesFor: (n: number) => BotProfile[], n: number, base = 1): Tally {
  const mode = MODES[modeId];
  const players = profilesFor(0).length;
  const t: Tally = {
    win: Array(players).fill(0),
    loss: Array(players).fill(0),
    byType: {},
    forfeits: 0,
    plies: [],
    maxSteps: 0,
    n,
  };
  for (let i = 0; i < n; i++) {
    const r = playGame(base + i * 7919, mode, profilesFor(i));
    t.win[idx(r.winner)]++;
    t.loss[idx(r.loser)]++;
    t.plies.push(r.plies);
    t.maxSteps = Math.max(t.maxSteps, r.steps);
    // The TRUE cause of the loss, straight from the event stream.
    const el = r.state.events.find((e) => e.t === 'eliminate') as
      | { t: 'eliminate'; byType: string | null }
      | undefined;
    if (!el || el.byType == null) t.forfeits++;
    else t.byType[el.byType] = (t.byType[el.byType] ?? 0) + 1;
  }
  return t;
}

const pct = (x: number, n: number): number => Math.round((1000 * x) / n) / 10;

describe('seat fairness — no seat order advantage', () => {
  for (const modeId of Object.keys(MODES)) {
    for (const players of [3, 4]) {
      it(`${modeId} ${players}p: every seat wins and loses near 1/${players}`, () => {
        const n = 360;
        const t = run(modeId, () => Array.from({ length: players }, (_, i) => bal(i)), n);
        const fair = 100 / players;
        // eslint-disable-next-line no-console
        console.log(
          `[seat ${modeId} ${players}p] win% ${t.win.map((w) => pct(w, n)).join('/')} ` +
            `loss% ${t.loss.map((l) => pct(l, n)).join('/')} plies~${Math.round(
              t.plies.reduce((a, b) => a + b, 0) / n,
            )}`,
        );
        for (let seat = 0; seat < players; seat++) {
          expect(Math.abs(pct(t.win[seat], n) - fair)).toBeLessThanOrEqual(9);
          expect(Math.abs(pct(t.loss[seat], n) - fair)).toBeLessThanOrEqual(9);
        }
      });
    }
  }
});

describe('no rote script dominates — the bluff is load-bearing', () => {
  for (const modeId of Object.keys(MODES)) {
    it(`${modeId}: always-truth / always-bluff / always-peek do not beat balanced`, () => {
      const n = 360;
      const players = 4;
      const fair = 100 / players;
      const balAll = run(modeId, () => Array.from({ length: players }, (_, i) => bal(i)), n, 5);
      const baseline = pct(balAll.win[0], n);
      // seat 0 plays each rote script; seats 1-3 stay balanced.
      const arms: BotProfile['forceReceive'][] = ['truth', 'bluff', 'peek'];
      const line: string[] = [`balanced seat0 win ${baseline}% (fair ${fair})`];
      for (const arm of arms) {
        if (arm === 'peek' && !MODES[modeId].rules.peek) continue;
        const t = run(modeId, () => [rote(0, arm), bal(1), bal(2), bal(3)], n, 9);
        const roteWin = pct(t.win[0], n);
        line.push(`${arm} ${roteWin}%`);
        // The real question: does a mindless rote script BEAT the balanced reader?
        // If it did, the bluff would be fake. Allow only sampling noise above it.
        expect(roteWin).toBeLessThanOrEqual(baseline + 6);
      }
      // eslint-disable-next-line no-console
      console.log(`[rote ${modeId}] ${line.join(' | ')}`);
    });
  }
});

describe('no critter is a death sentence', () => {
  for (const modeId of Object.keys(MODES)) {
    it(`${modeId}: losses spread evenly across every type`, () => {
      const n = 480;
      const players = 4;
      const t = run(modeId, () => Array.from({ length: players }, (_, i) => bal(i)), n, 13);
      const types = MODES[modeId].rules.types;
      const kills = n - t.forfeits;
      const share = 100 / types.length;
      // eslint-disable-next-line no-console
      console.log(
        `[types ${modeId}] ${types.map((ty) => `${ty}:${pct(t.byType[ty] ?? 0, kills)}%`).join(' ')} (forfeit ${pct(t.forfeits, n)}%)`,
      );
      for (const ty of types) {
        // Share of the THRESHOLD deaths, so a forfeit never pollutes the type stat.
        expect(Math.abs(pct(t.byType[ty] ?? 0, kills) - share)).toBeLessThanOrEqual(9);
      }
    });
  }
});

describe('the signature "collect N" loss actually fires — few forfeits', () => {
  for (const modeId of Object.keys(MODES)) {
    for (const players of [3, 4, 6]) {
      it(`${modeId} ${players}p: forfeit rate stays low`, () => {
        const t = run(modeId, () => Array.from({ length: players }, (_, i) => bal(i)), 300, 33);
        // eslint-disable-next-line no-console
        console.log(`[forfeit ${modeId} ${players}p] ${pct(t.forfeits, 300)}%`);
        expect(pct(t.forfeits, 300)).toBeLessThanOrEqual(18);
      });
    }
  }
});

describe('every game terminates and is not a permanent blowout', () => {
  for (const modeId of Object.keys(MODES)) {
    it(`${modeId}: bounded length, never hits the safety cap`, () => {
      const mode = MODES[modeId];
      const players = 4;
      const deckSize = mode.rules.types.length * deckCopies(mode.rules, players);
      const cap = deckSize * 6 + 500;
      const t = run(modeId, () => [bal(0), bal(1), bal(2), bal(3)], 200, 21);
      expect(t.maxSteps).toBeLessThan(cap);
      const avg = t.plies.reduce((a, b) => a + b, 0) / t.plies.length;
      expect(avg).toBeGreaterThan(3); // not decided on the opening pass
      expect(Math.max(...t.plies)).toBeLessThanOrEqual(deckSize);
    });
  }
});
