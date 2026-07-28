# Squirm

**Slide a critter face-down, say what it is, and lie if you dare — collect four of a kind and you're out.**

🎮 Play: https://squirm.benrichardson.dev

## What it is

Squirm is a face-to-face bluffing card game about reading the *player*, not the
board. On your turn you slide one card face-down to a rival and **name a critter**
— the truth, or a bald-faced lie. They have to decide: **believe** you, **call
your bluff**, or — the twist — **peek and pass it on** to a third player with a
lie of their own. Whoever guesses wrong when a card is finally challenged keeps it
face-up in front of them. **Collect four of one critter (three in Swarm) and
you're out.** Last one un-buried wins.

The tension is targeted: the whole table piles claims on whoever is already
sitting on three spiders, and a "believe" can be the trap while a "call bluff"
hands you the very card you feared. Every player's honesty is on show — a caught
lie is recorded under their name — so you learn who to trust.

**Solo first:** play instantly against three bots, each with its own bluffing
personality (an honest one, a reckless one, a sly one you learn to read). **With
friends:** peer-to-peer rooms for 2–6 — no login, no server, just a shared link,
code or QR. Three or four players is the sweet spot; two is a lighter believe-or-
doubt duel.

## How to play

- **Your turn:** tap a card, tap a rival, tap the critter you want to *claim* it
  is (true or a lie).
- **Their turn to react:** **Believe**, **Call bluff**, or **Peek & pass** (a
  limited resource — spend it well; and passing on needs a third player).
- **Goal:** avoid collecting the threshold count of any one critter. Last player
  standing wins.
- Desktop: number/letter keys mirror the taps; on mobile it's all thumb-friendly
  taps, ≥44px targets, no pinch-zoom.

## Multiplayer

Live peer-to-peer for 2–6 players, **host-authoritative** because the game has
genuine hidden information: the host's browser holds the deck and every card's
true identity, and gossips only the public trail (who passed to whom, the spoken
claim, the reveal). Each player is privately dealt their own hand. There is **no
game server** — a public WebRTC signalling relay only brokers the initial
connection, disclosed in the About panel. If the host leaves, another player takes
over the deal (their browser rebuilds the table from the last snapshot plus each
survivor re-attesting their own hand) so the round can still finish. Every round
after the first is a rematch **inside the same room** — the mesh never drops.

## Tech

- Vite 6 + vanilla TypeScript, DOM/CSS rendering (crisp text, big tap targets)
- Procedural SVG critters, procedural Web Audio SFX — no asset files, offline-capable
- Shared engine ([`@ben-gy/game-engine`](https://github.com/ben-gy/gh-game-engine)):
  P2P netcode (Trystero), multi-round rematch sessions, lobby + join-QR, seeded RNG,
  mobile hardening
- Vitest for the pure rules, a balance sim (seat fairness, no dominant rote script,
  no death-sentence critter), an event-stream mechanism audit, contrast, and the full
  P2P contract (host election, takeover, rematch, one-room-per-session, room codes)
- GitHub Pages hosting

No cookies, no fingerprinting, no third-party fonts. Anonymous, cookie-less
page-view counts via Cloudflare Web Analytics.

## Local dev

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

## License

[GNU Affero General Public License v3.0 or later](./LICENSE), with an attribution
requirement added under section 7(b) — see [ADDITIONAL-TERMS.md](./ADDITIONAL-TERMS.md).

A separate commercial licence without the AGPL's source-disclosure obligations is
available on request: <hi@ben.gy>.

Third-party components keep their own licences — see [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).
