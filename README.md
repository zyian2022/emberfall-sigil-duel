# emberfall-sigil-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/zyian2022/emberfall-sigil-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/zyian2022/emberfall-sigil-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall — Duel of Four Sigils** is an original lane-duelling card game. Hold three shrines whose sigils rotate every round, chain cards of one sigil to discount the rest, read the Hollow Warden's announced intent, and bring it from 20 life to zero before it brings you there.

Four sigils, told apart by shape and colour: ▲ Ember burns through, ● Tide endures and draws, ◆ Grove grows and mends, ★ Gale strikes first. A creature played on its own sigil's shrine gains **Resonance +1/+1**; after your first card of a sigil each turn, further cards of that sigil cost **1 less** (Sigil Chain). Keywords: Rush, Pierce, Lifedrain, Insight and Guard. Three difficulties, synthesised sound, particles, floating combat numbers, full keyboard play (1–7 pick a card, Q W E choose a lane, Enter ends the turn, H help, M mute) and a deterministic seed (`?seed=N`).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The game is static files under `game/` with no build step and no network requests; any static HTTP server can serve it. `main.ts` is the competition entrypoint: it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes the dossier. Source layout: `game/src/cards.js` (sigils and card pool), `state.js` (pure duel rules), `ai.js` (the Warden's legible brain), `render.js` (table, hands, overlays), `input.js`, `effects.js` (sound and particles) and `shots.js` (deterministic screenshot staging).

---

<sub>Entered on [make.fun](https://make.fun/?ref=a751r6z2&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
