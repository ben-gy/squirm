# Game Plan: Squirm

## Overview
- **Name:** Squirm
- **Repo name:** squirm
- **Tagline:** Slide a critter face-down, say what it is, and lie if you dare — collect four of a kind and you're out.
- **Genre (directory category):** card

## Core Loop
On your turn you slide ONE card from your hand face-down to another player and **declare a creature** ("this is a spider") — true or a bald-faced lie, your choice. The receiver must read *you*, not the board, and resolve it: call **Truth** (I believe you), call **Bluff** (you're lying), or — the twist — **Peek & Pass** it on to a third player with a fresh claim of their own. When a card is finally challenged and revealed, whoever guessed **wrong** takes it face-up into their menagerie. **You LOSE the instant you collect the threshold count (4, or 3 in Swarm) of any one creature** — so the danger is targeted: the whole table piles claims on whoever is already sitting on three spiders. Win by being the one nobody could bury.

Tension: every card can travel the whole table, and a "believe" can be the trap while a "bluff" hands you the very card you feared. Read the person.

## Controls
- **Primary input:** touch — **chosen on purpose (principle #23):** this is a read-the-person *card* game; the decisions are select-a-card, pick-a-target, pick-a-claim, believe/doubt — pointing/selecting, never a shake or tilt. A sensor would actively hurt it (the whole point is watching faces at a table, and #23 forbids audio/video on the wire). This is also a **queue idea**, and the queue takes priority over the sensor pull. The last four builds were tap/type and the last sensor game (uproar) was 5 builds ago — a sensor build is still due on the next NON-queue run, flagged here.
- **Desktop:** number keys pick a hand card, letters/arrows pick target + claim, Enter confirms; T = Truth, B = Bluff, P = Peek.
- **Mobile:** tap a hand card to lift it (engine `/drag` — tap first-class, drag-to-a-player as an enhancement), tap a target player, tap a claimed creature from the picker. Receiver gets three big ≥44px buttons: **Truth · Bluff · Peek**. No D-pad, no reach-across.

## Multiplayer
- **Mode:** live P2P (with a fully-complete solo-vs-bots mode as the instant single-player first surface).
- **Shape:** **versus** — and this one is versus *on purpose*, not by default: it is a hidden-information bluffing game where reading and out-fooling opponents IS the verb. Co-op has nothing to hide from a shared side; a shared-world has no stakes. The social read only exists because we are trying to bury each other.
- **Players:** solo default **4** (you + 3 bots); live P2P **2–6**. 3–4 is the sweet spot. **2P is a valid lighter duel** (peek-and-pass simply has no legal third target, so it auto-degrades to a pure believe/bluff lie-detector — exactly what Snap mode is built for). `minPlayers = 2` so a friend-duel and the mandatory 2-tab smoke test both work; the game is honest in copy that 3–4 is best.
- **Topology:** **host-authoritative star** (genuine hidden info). The host holds the shuffled deck, every hand's true identities, and each in-flight card's true face. It gossips ONLY public state: whose turn, hand *counts*, every face-up menagerie, the in-flight card's *declared* type + pass trail + who peeked (never the true face until reveal), and on resolution the reveal + who took it. Each peer is pushed its OWN hand privately (targeted send). Peers send actions to the host.
  - **Channels (≤12b):** `snap` (public→all), `hand` (private hand→one), `act` (action→host), `htake` (takeover: re-attest request→all), `hgive` (hand re-attest reply→new host).
- **Late joiner:** `RoundInfo.seated=false` → spectator view via lobby ("round in progress — you're in the next one"), never a dead screen; seated next round.
- **Host leaves → takeover (contract gate #2):** modelled exactly on nightwire's proven re-attest. **Crucially, Cockroach Poker deals the WHOLE deck into hands — there is NO undealt draw pile to lose.** So the promoted peer rebuilds *all* public state from its last snapshot, **rewinds any in-flight card back into its giver's hand**, then asks every survivor to re-attest their OWN hand (each peer keeps its hand locally, so it can answer) via `htake`/`hgive`, reconstructs full authoritative state, and resumes — the game keeps running and still reaches game-over. A peer promoted before any snapshot arrived is handed back to the lobby (`onStranded`), never frozen.
- **End of round → rematch (MANDATORY):** lobby → round → results → round, one living room, via `createRounds`. "Play again" is a vote + new round number + host's frozen seed/roster — **never touches the Net**. Waiting shows a visible countdown (`startsInMs`); host can force-start; a decliner/closer doesn't deadlock (round starts without them via grace); a host leaving on results → the promoted peer runs the rematch inheriting the running **match tally** from public gossip. Back-to-lobby ≠ leave.
- **Determinism:** the shuffle comes only from the frozen lobby seed via `rng.ts`; bots are solo-only (host-run); no `Math.random` for anything shared.

## Juice Plan
- Card **slides** to its target (transform tween), **flips** on reveal (3D-ish CSS), settles into a menagerie with a bounce.
- **Screen shake + a "CAUGHT!" / "FOOLED!" stamp** on the reveal, coloured by who was right.
- **Particle burst** in the critter's colour when a card is revealed; a **danger pulse** on any menagerie row at threshold-1 (three-of-a-kind), with a low warning tone.
- Procedural SFX (`@ben-gy/game-engine/sound`): `slide` (whoosh) on pass, `flip` (click) on reveal, `ding` on a correct read, `buzz` on a wrong one, `thud` on elimination, `tick`/`select` for the countdown. `navigator.vibrate` on reveal + loss. Mute persisted.
- Eased motion throughout; `prefers-reduced-motion` drops shake + heavy particles.

## Style Direction
**Vibe:** cozy-grotesque — a warm card-table felt, charming cute-icky critters (rounded, big-eyed, never photoreal insects), chunky cards.
**Palette:** warm dark felt background; six critter colours chosen colour-blind-safe (each critter ALSO has a unique silhouette so colour is never the only cue): spider (violet), roach (amber), fly (cyan), grub (green), rat (rose), bat (slate-blue). All ≥3:1 on card/felt/panel; text ≥4.5:1.
**Theme:** dark (card-table-at-night).
**Reference feel:** the charm of a well-made party card app; cute-grotesque like a friendly monster sticker set. No IP, all procedural SVG.

## Technical Architecture
- **Stack:** Vanilla TypeScript + Vite.
- **Render:** DOM/CSS (card/board game default — crisp text, easy ≥44px hit targets, trivially responsive, accessible). Critters are inline procedural SVG.
- **Engine modules (imported, never copied):** net, rematch, turn, lobby, qr (via lobby), rng, sound, storage, drag, mobile (+ mobile.css).
- **Persistence:** localStorage settings (mute, reduced-motion, seen-help) + solo best streak / win count via `storage.ts`.

## Non-Goals
- No public drop-in board / noticeboard this run (a private read-the-person game with friends is the shape; public strangers add IP-exposure for little gain). Private rooms + QR/link/code only.
- No async-seed mode (hidden info makes a shared-seed async score meaningless).
- No 7th+ player, no team variant, no chat.

## How To Play (player-facing copy)
Slide a card face-down to a rival and **name a creature** — the truth, or a lie. They must decide: **believe you**, **call your bluff**, or **peek and pass it on** with a lie of their own. Guess wrong and the card lands face-up in front of you. **Collect four of one creature and you're out.** Last one un-buried wins. Read the player, not the card.
