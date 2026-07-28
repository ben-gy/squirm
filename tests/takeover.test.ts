/**
 * takeover.test.ts — live-P2P contract gate #2, the automated half. When the host
 * leaves, a promoted peer must rebuild the authoritative table from its last snapshot
 * plus the survivors' re-attested hands, and keep the game running until it can end.
 *
 * Squirm is host-authoritative with genuine hidden info, so this is the load-bearing
 * test: the deck lives only in the host's head. Because there is NO draw pile (the
 * whole deck is dealt), and each hand's owner keeps it locally, re-attest recovers
 * everything — this proves it end-to-end with three real Sessions on an in-memory wire
 * and no network.
 */

import { afterEach, describe, expect, it } from 'vitest';
import { Session, type Action, type Transport, type HandAttest } from '../src/session';
import { MODES } from '../src/modes';
import type { PublicState, PrivateView } from '../src/game';

const IDS = ['pA', 'pB', 'pC'] as const;
type Id = (typeof IDS)[number];

class Wire {
  sessions = new Map<Id, Session>();
  register(id: Id, s: Session): void {
    this.sessions.set(id, s);
  }
  transport(self: Id): Transport {
    const others = (): Id[] => IDS.filter((x) => x !== self && this.sessions.has(x));
    return {
      sendSnap: (pub: PublicState) => others().forEach((o) => this.sessions.get(o)!.onSnapshot(pub)),
      sendPriv: (to: string, priv: PrivateView) => this.sessions.get(to as Id)?.onPrivate(priv),
      sendAct: (a: Action) => others().forEach((o) => this.sessions.get(o)!.onAction(self, a)),
      requestHands: () => others().forEach((o) => this.sessions.get(o)!.onHandRequest(self)),
      sendHand: (to: string, attest: HandAttest) =>
        this.sessions.get(to as Id)?.onHandReply(self, attest),
    };
  }
  drop(id: Id): void {
    this.sessions.delete(id);
    for (const s of this.sessions.values()) s.onPeerLeave(id);
  }
}

let live: Session[] = [];
function mk(wire: Wire, id: Id, mode = MODES.swarm): Session {
  const s = new Session({
    selfId: id,
    solo: false,
    transport: wire.transport(id),
    roster: [...IDS],
    rules: mode.rules,
    onPublic: () => {},
    onPrivate: () => {},
  });
  wire.register(id, s);
  live.push(s);
  return s;
}

afterEach(() => {
  live.forEach((s) => s.destroy());
  live = [];
});

/** Drive whoever must act next through the given host's authoritative view. */
function driveOnce(host: Session, wire: Wire): boolean {
  const s = host.authoritative();
  if (!s || s.phase !== 'play') return false;
  const actorId = s.inFlight ? (s.inFlight.peeking ?? s.inFlight.to) : s.turn;
  const actor = wire.sessions.get(actorId as Id);
  if (!actor) return false;
  if (s.inFlight) {
    actor.act({ t: 'guess', g: 'truth' }); // believe everything (no peeks) — always terminates
  } else {
    const seat = s.seats.find((x) => x.id === actorId)!;
    if (seat.hand.length === 0) return false; // a forfeit is host-timer driven; stop here
    const to = s.seats.find((x) => x.alive && x.id !== actorId)!.id;
    actor.act({ t: 'play', cardId: seat.hand[0].id, to, claim: seat.hand[0].type });
  }
  return true;
}

describe('a promoted peer takes over a hidden-info table', () => {
  it('before promotion, a client holds no authoritative state', () => {
    const wire = new Wire();
    const a = mk(wire, 'pA');
    const b = mk(wire, 'pB');
    mk(wire, 'pC');
    a.startAsHost(7777, IDS.map((id) => ({ id, name: id, bot: false })));
    expect(a.hosting()).toBe(true);
    expect(b.hosting(), 'a client must not think it is the host').toBe(false);
    expect(b.authoritative(), 'a client mutates no shared state').toBeNull();
  });

  it('the host leaving hands the deal to the min-id survivor, who finishes the round', () => {
    const wire = new Wire();
    const a = mk(wire, 'pA');
    const b = mk(wire, 'pB');
    const c = mk(wire, 'pC');
    a.startAsHost(31337, IDS.map((id) => ({ id, name: id, bot: false })));

    // Play a handful of real plies with A hosting.
    for (let i = 0; i < 6 && a.authoritative()?.phase === 'play'; i++) driveOnce(a, wire);
    expect(a.authoritative()!.ply, 'the game should have advanced under the first host').toBeGreaterThan(0);

    // A leaves. B is the min-id survivor and must take the deal.
    wire.drop('pA');
    a.destroy();
    b.setHost(true);

    expect(b.hosting(), 'the promoted peer must take authority').toBe(true);
    const rebuilt = b.authoritative();
    expect(rebuilt, 'it rebuilt the table from the snapshot + re-attested hands').not.toBeNull();
    // A is gone; B and C remain playable with their real hands recovered.
    const aliveIds = rebuilt!.seats.filter((x) => x.alive).map((x) => x.id).sort();
    expect(aliveIds).toEqual(['pB', 'pC']);
    expect(rebuilt!.seats.find((x) => x.id === 'pB')!.hand.length).toBeGreaterThan(0);
    expect(rebuilt!.seats.find((x) => x.id === 'pC')!.hand.length).toBeGreaterThan(0);

    // The game keeps running under the new host and reaches an end.
    let steps = 0;
    while (b.authoritative()?.phase === 'play' && steps++ < 2000) driveOnce(b, wire);
    expect(b.authoritative()!.phase, 'the promoted host must be able to reach game-over').toBe('over');
    expect(b.authoritative()!.loserId).not.toBeNull();
  });

  it('a peer promoted before ANY snapshot arrived is handed back, never frozen', () => {
    const wire = new Wire();
    mk(wire, 'pA'); // never starts a deal
    const b = mk(wire, 'pB');
    let stranded = false;
    // Replace B with one that reports stranding.
    b.destroy();
    const b2 = new Session({
      selfId: 'pB',
      solo: false,
      transport: wire.transport('pB'),
      roster: [...IDS],
      rules: MODES.swarm.rules,
      onPublic: () => {},
      onPrivate: () => {},
      onStranded: () => (stranded = true),
    });
    live.push(b2);
    b2.setHost(true); // promoted with no pub at all
    expect(b2.hosting(), 'cannot host a table it never saw').toBe(false);
    expect(stranded, 'the player is sent back to the lobby, not frozen').toBe(true);
  });
});
