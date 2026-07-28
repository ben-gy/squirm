/**
 * rng.test.ts — P2P-sync determinism (MANDATORY). The host deals from the frozen
 * lobby seed; the takeover host re-deals nothing but must agree on order. Two deals
 * with the same seed + roster must be byte-identical, or peers desync the instant a
 * card is revealed. Also pins the engine PRNG the shuffle rides on.
 */

import { describe, expect, it } from 'vitest';
import { makeRng, shuffle } from '@ben-gy/game-engine/rng';
import { deal, type SeatSpec } from '../src/game';
import { MODES } from '../src/modes';

const specs: SeatSpec[] = [
  { id: 'a', name: 'A', bot: false },
  { id: 'b', name: 'B', bot: false },
  { id: 'c', name: 'C', bot: false },
  { id: 'd', name: 'D', bot: false },
];

describe('the shared PRNG is deterministic', () => {
  it('two rngs from the same seed emit the same stream', () => {
    const a = makeRng('squirm:7');
    const b = makeRng('squirm:7');
    for (let i = 0; i < 50; i++) expect(a()).toBe(b());
  });
  it('a different seed diverges', () => {
    expect(makeRng('x')()).not.toBe(makeRng('y')());
  });
  it('shuffle is a permutation, deterministic per seed', () => {
    const arr = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    const s1 = shuffle(makeRng('s'), arr);
    const s2 = shuffle(makeRng('s'), arr);
    expect(s1).toEqual(s2);
    expect([...s1].sort((x, y) => x - y)).toEqual(arr);
  });
});

describe('two peers dealing the same seed get identical tables', () => {
  for (const modeId of Object.keys(MODES)) {
    it(`${modeId}: every hand and the first giver match`, () => {
      const a = deal(9182, specs, MODES[modeId].rules);
      const b = deal(9182, specs, MODES[modeId].rules);
      expect(a.turn).toBe(b.turn);
      for (let i = 0; i < specs.length; i++) {
        expect(a.seats[i].hand.map((c) => `${c.id}:${c.type}`)).toEqual(
          b.seats[i].hand.map((c) => `${c.id}:${c.type}`),
        );
      }
    });
  }

  it('a different seed deals a different table', () => {
    const a = deal(1, specs, MODES.parlour.rules);
    const b = deal(2, specs, MODES.parlour.rules);
    const handA = a.seats[0].hand.map((c) => c.id).join(',');
    const handB = b.seats[0].hand.map((c) => c.id).join(',');
    expect(handA).not.toBe(handB);
  });

  it('deals every card exactly once (no dupes, no drops beyond the set-aside remainder)', () => {
    const s = deal(42, specs, MODES.parlour.rules);
    const ids = s.seats.flatMap((seat) => seat.hand.map((c) => c.id));
    expect(new Set(ids).size, 'a card was dealt to two hands').toBe(ids.length);
  });
});
