// SPDX-License-Identifier: AGPL-3.0-or-later
// Headless bot-vs-bot driver for the balance sim + mechanism audit. Plays the REAL
// pure engine; the driver is the "host" so it may read the in-flight true type when
// a bot elects to peek (exactly what peeking reveals to that bot in the live game).
import {
  deal,
  play,
  peekPass,
  guess,
  forfeit,
  privateView,
  publicView,
  peekTargets as legalPeekTargets,
  canPeek,
  outOfMoves,
  deckCopies,
  type GameState,
} from '../../src/game';
import { chooseGive, chooseReceive, choosePeek, type BotProfile } from '../../src/bot';
import type { Mode } from '../../src/modes';

export interface SimResult {
  state: GameState;
  loser: string;
  winner: string;
  ranking: string[];
  plies: number;
  steps: number;
}

/** Play one full game. `profiles[i]` drives seat i (id `p{i}`). */
export function playGame(seed: number, mode: Mode, profiles: BotProfile[]): SimResult {
  const specs = profiles.map((p, i) => ({ id: `p${i}`, name: p.name || `p${i}`, bot: true }));
  const byId = new Map(profiles.map((p, i) => [`p${i}`, p]));
  let s: GameState = deal(seed, specs, mode.rules);

  const MAX = mode.rules.types.length * deckCopies(mode.rules, profiles.length) * 6 + 500;
  let steps = 0;
  while (s.phase === 'play' && steps < MAX) {
    steps++;
    const pub = publicView(s);
    if (!s.inFlight) {
      const giverId = s.turn;
      if (outOfMoves(s, giverId)) {
        s = forfeit(s, giverId);
        continue;
      }
      const p = byId.get(giverId)!;
      const g = chooseGive(pub, giverId, privateView(s, giverId)!, p);
      if (!g) {
        s = forfeit(s, giverId);
        continue;
      }
      const next = play(s, giverId, g.cardId, g.to, g.claim);
      s = next === s ? forfeit(s, giverId) : next; // an illegal choice must never stall
    } else {
      const rid = s.inFlight.to;
      const p = byId.get(rid)!;
      const targets = legalPeekTargets(s);
      const rc = chooseReceive(pub, rid, privateView(s, rid)!, p, canPeek(s), targets);
      if (rc.action === 'peek' && targets.length) {
        const trueType = s.inFlight.type; // the driver is the host; peeking reveals it
        const { to, claim } = choosePeek(pub, rid, trueType, p, targets);
        const next = peekPass(s, rid, to, claim);
        s = next === s ? guess(s, rid, 'truth') : next;
      } else {
        s = guess(s, rid, rc.action === 'bluff' ? 'bluff' : 'truth');
      }
    }
  }
  // Safety net: a game that somehow never terminated is a bug the test should see.
  const loser = s.loserId ?? s.turn;
  const ranking = s.ranking.length ? s.ranking : [loser];
  return { state: s, loser, winner: ranking[0], ranking, plies: s.ply, steps };
}

export const idx = (id: string): number => Number(id.slice(1));
