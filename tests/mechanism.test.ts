/**
 * mechanism.test.ts — principle #21. A balance sim measures OUTCOMES; a broken
 * resolution rule just shifts who wins, which the outcome cannot catch. So audit the
 * MECHANISM over the event stream, at ZERO tolerance, from OUTSIDE the engine — the
 * rule is re-derived here from first principles, never imported from game.ts (that
 * would be a tautology, green even on a mutated formula).
 *
 * The contract, stated independently:
 *   - a card is revealed to be `trueType`; the claim was `claim`.
 *   - the receiver called `guess` ('truth' = believe, 'bluff' = doubt).
 *   - the receiver is RIGHT iff (guess==='truth') === (claim===trueType).
 *   - a RIGHT receiver hands the card to the GIVER (`from`); a WRONG receiver TAKES it.
 *   - a peek may only happen when the mode allows it AND a fresh target existed.
 *   - a player is eliminated iff a take put them at the threshold of one type.
 */

import { describe, expect, it } from 'vitest';
import { MODES } from '../src/modes';
import { BALANCED, type BotProfile } from '../src/bot';
import { playGame } from './helpers/sim';

const bal = (i: number): BotProfile => ({ id: `p${i}`, name: `B${i}`, ...BALANCED });

interface Audit {
  resolves: number;
  peeks: number;
  takes: number;
  misResolved: number; // receiverCorrect computed wrong
  misTaker: number; // wrong player took the card
  illegalPeek: number; // peek in a no-peek mode
  badEliminate: number; // eliminated without reaching threshold
}

function auditGame(modeId: string, seed: number): Audit {
  const mode = MODES[modeId];
  const r = playGame(seed, mode, [bal(0), bal(1), bal(2), bal(3)]);
  const a: Audit = {
    resolves: 0,
    peeks: 0,
    takes: 0,
    misResolved: 0,
    misTaker: 0,
    illegalPeek: 0,
    badEliminate: 0,
  };
  // Track each seat's pile counts independently to check the eliminate rule.
  const piles = new Map<string, Map<string, number>>();
  for (const ev of r.state.events) {
    if (ev.t === 'peek') {
      a.peeks++;
      if (!mode.rules.peek) a.illegalPeek++;
    } else if (ev.t === 'resolve') {
      a.resolves++;
      // Independent re-derivation of the whole rule:
      const believed = ev.guess === 'truth';
      const claimWasTrue = ev.claim === ev.trueType;
      const expectedCorrect = believed === claimWasTrue;
      const expectedTaker = expectedCorrect ? ev.from : ev.receiver;
      if (ev.receiverCorrect !== expectedCorrect) a.misResolved++;
      if (ev.taker !== expectedTaker) a.misTaker++;
    } else if (ev.t === 'take') {
      a.takes++;
      const m = piles.get(ev.taker) ?? new Map<string, number>();
      m.set(ev.type, (m.get(ev.type) ?? 0) + 1);
      piles.set(ev.taker, m);
      // the engine's reported count must match our independent tally
      if (m.get(ev.type) !== ev.count) a.misResolved++;
    } else if (ev.t === 'eliminate' && ev.byType) {
      const reached = piles.get(ev.id)?.get(ev.byType) ?? 0;
      if (reached < mode.rules.threshold) a.badEliminate++;
    }
  }
  return a;
}

describe('the resolution rule holds on every card, across every mode', () => {
  for (const modeId of Object.keys(MODES)) {
    it(`${modeId}: zero mis-resolutions over 200 seeded games`, () => {
      const total: Audit = {
        resolves: 0,
        peeks: 0,
        takes: 0,
        misResolved: 0,
        misTaker: 0,
        illegalPeek: 0,
        badEliminate: 0,
      };
      for (let i = 0; i < 200; i++) {
        const a = auditGame(modeId, 1 + i * 6151);
        for (const k of Object.keys(total) as (keyof Audit)[]) total[k] += a[k];
      }
      expect(total.resolves, 'the sim produced no cards to audit').toBeGreaterThan(1000);
      expect(total.misResolved, 'a claim was resolved against the wrong truth').toBe(0);
      expect(total.misTaker, 'the wrong player took the card').toBe(0);
      expect(total.illegalPeek, 'a peek happened in a no-peek mode').toBe(0);
      expect(total.badEliminate, 'a player was out below the threshold').toBe(0);
      // Snap must have zero peeks at all; peek modes must exercise the path.
      if (!MODES[modeId].rules.peek) expect(total.peeks).toBe(0);
      else expect(total.peeks, 'the peek path was never exercised').toBeGreaterThan(0);
    });
  }
});
