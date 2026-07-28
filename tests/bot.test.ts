/**
 * bot.test.ts — the bot always produces a LEGAL move (an illegal choice would stall a
 * solo game), never sees the in-flight truth when deciding truth/bluff (that would be
 * cheating), and its forced-policy hooks work for the balance sim.
 */

import { describe, expect, it } from 'vitest';
import { deal, play, publicView, privateView, peekTargets, legalTargets, seatOf } from '../src/game';
import { MODES } from '../src/modes';
import { chooseGive, chooseReceive, choosePeek, PROFILES, BALANCED, type BotProfile } from '../src/bot';

const specs = [
  { id: 'p0', name: 'A', bot: true },
  { id: 'p1', name: 'B', bot: true },
  { id: 'p2', name: 'C', bot: true },
  { id: 'p3', name: 'D', bot: true },
];
const P = (i: number): BotProfile => ({ id: `p${i}`, name: `B${i}`, ...BALANCED });

describe('chooseGive always yields a legal pass', () => {
  it('a held card, a real opponent, a claim in the deck', () => {
    for (let seed = 0; seed < 40; seed++) {
      const s = deal(seed, specs, MODES.parlour.rules);
      const giver = s.turn;
      const g = chooseGive(publicView(s), giver, privateView(s, giver)!, P(0))!;
      expect(g).not.toBeNull();
      const hand = seatOf(s, giver)!.hand.map((c) => c.id);
      expect(hand).toContain(g.cardId);
      expect(legalTargets(s, giver)).toContain(g.to);
      expect(MODES.parlour.rules.types).toContain(g.claim);
      // and the move is accepted by the engine
      expect(play(s, giver, g.cardId, g.to, g.claim)).not.toBe(s);
    }
  });
});

describe('chooseReceive never peeks at the truth to decide, and only peeks when legal', () => {
  it('returns truth/bluff/peek and the private view carries no truth for the receiver', () => {
    const s = deal(5, specs, MODES.parlour.rules);
    const f = play(s, s.turn, seatOf(s, s.turn)!.hand[0].id, legalTargets(s, s.turn)[0], 'spider');
    const rid = f.inFlight!.to;
    const priv = privateView(f, rid)!;
    expect(priv.inFlightTrueType, 'the receiver must not be handed the truth').toBeNull();
    const rc = chooseReceive(publicView(f), rid, priv, P(1), peekTargets(f).length > 0, peekTargets(f));
    expect(['truth', 'bluff', 'peek']).toContain(rc.action);
  });

  it('choosePeek picks a fresh target and a claim in the deck', () => {
    const s = deal(9, specs, MODES.parlour.rules);
    const f = play(s, s.turn, seatOf(s, s.turn)!.hand[0].id, legalTargets(s, s.turn)[0], 'spider');
    const targets = peekTargets(f);
    const pk = choosePeek(publicView(f), f.inFlight!.to, f.inFlight!.type, P(1), targets);
    expect(targets).toContain(pk.to);
    expect(MODES.parlour.rules.types).toContain(pk.claim);
  });

  it('a forced rote policy is honoured', () => {
    const s = deal(11, specs, MODES.parlour.rules);
    const f = play(s, s.turn, seatOf(s, s.turn)!.hand[0].id, legalTargets(s, s.turn)[0], 'spider');
    const rid = f.inFlight!.to;
    const forced: BotProfile = { id: rid, name: 'R', ...BALANCED, forceReceive: 'bluff' };
    expect(chooseReceive(publicView(f), rid, privateView(f, rid)!, forced, false, []).action).toBe('bluff');
  });
});

describe('the personalities are genuinely different reads', () => {
  it('lie rates and suspicion span a real range', () => {
    const lies = PROFILES.map((p) => p.lieRate);
    expect(Math.max(...lies) - Math.min(...lies)).toBeGreaterThan(0.25);
    expect(PROFILES.length).toBeGreaterThanOrEqual(4);
  });
});
