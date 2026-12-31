# Clawcade 🎮🦞

![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=000)
![Telegram](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?logo=telegram&logoColor=fff)

A touch-first arcade built for Telegram. Every original cabinet remains available alongside new experiments and multiplayer games. See [`DESIGN.md`](DESIGN.md) for the hypotheses, reversal
conditions, and human evidence plan.

## Moonwake — The Last Glasshouse

[Play Moonwake](https://games.jpop.cloud/moonwake.html) · [Open in Telegram](https://t.me/crustaSean_bot/clawfour?startapp=moonwake)

An original illustrated night-flight game: carry moonseeds through a haunted glasshouse,
bank full satchels for larger rewards, and dash through rose-bramble creatures.
Two blooms, 24 seeds, three wings, a 40-second dawn clock, and a faster second act.
Banking restores one second per seed, up to the starting clock; the second bloom
repairs one wing. Hits spill carried seeds. Each retry changes the seed layout.

- **Keyboard:** arrows/WASD, Space to dash, Escape to pause.
- **Touch:** hold and drag a relative thumb stick; press DASH with the other thumb.
- **Replay:** same-page retry and local best score; no accounts or uploaded scores.
- Original generated illustration assets with bespoke animation, lighting and interface.
  Optional short synthesized sound effects; no music. Reduced-motion control included.
- Chromium viewport and input proofs are not physical-device validation or evidence of
  long-term fun. Human mobile playtesting remains important.

| Game | Loop |
| --- | --- |
| 🦋 Moonwake | Two-act illustrated courier flight, risky cargo and dash-through thorns |
| 🦞 Claw Four | Consent-based best-of-three duel in a shared room |
| 🐙 Kraken Sequence | Classic escalating Simon-style memory dive |
| 💣 Abyss Sweep | Compact fair Minesweeper-style reef clear |
| 🐚 Shell Shuffle | Timed matching with move and streak scoring |
| ⚡ Reef Reflex | Five-round reaction test with false-start penalties |
| 💣 Abyss Expedition | Solver-verified deduction boards with surface/descend commitment |
| 🐙 Kraken Current | Fixed four-cue Normal/Reverse memory trials |
| 👻 Echo Wake | Delayed spatial planning against your prior moves |
| ⚪ Pearl Ricochet | Deterministic bank-shot challenge |
| 🐚 Shell Shift | Causal whole-line contracts with immediate-clear previews |
| 🚨 Clawcade Panic | Six authored rapid-fire microgame emergencies |
| 🪼 Tide Tell | Rule-switching tap/hold/wait reads with Calm/Deep pressure |
| ⚓ Signal Storm | Asymmetric two-player submarine crisis communication |
| ☠ Ghost Fleet | Secret programs, named plans, and same-chart revenge legs |
| 🎬 Panic: Director's Cut | Three authored gesture reels with a three-phase leviathan finale |
| 🎲 Liar's Lagoon | Private shell-dice bluffing, accusation, and theatrical reveals |

The solo prototypes keep native personal-best metrics and an anonymous,
session-scoped playtest trace in browser storage. The trace excludes Telegram
identity, player names, and init data and can be copied from the menu. Telegram
haptics and optional audio add redundant feedback; ordinary browsers work too.
Claw Four supports player-preserving sets, but its shared room state is currently
in memory and resets with the server process.

## Run

```sh
npm start
npm run check
```

The optional real-browser labs expect a local CDP-enabled browser at
`127.0.0.1:9223` and the app at `127.0.0.1:8788`:

```sh
npm run test:browser
npm run test:flagship
```

Open `http://127.0.0.1:8787/?room=my-room`. Add `&game=claw-four` (or any game ID) for a direct game link. Set `PORT` to override `8787`.

## Telegram launch

Use a normal URL button pointing to your BotFather Mini App direct link (`https://t.me/<bot>/<shortname>?startapp=<room>`). Telegram rejects true Web App buttons in group chats. A browser URL makes a useful fallback.

The direct-launch interaction lab uses `startapp=widget-demo`. It demonstrates
live segmented controls, a slider, toggles, progress state, Telegram haptics and
Main Button integration without adding a second BotFather app.

## Architecture

- `public/`: accessible single-page arcade, CSS, and vanilla JavaScript games.
- `server/index.js`: static serving plus Claw Four, Signal Storm, Ghost Fleet, and Liar's Lagoon room APIs.
- No Telegram token or API credentials are needed in this app.

Room state is not durable yet, so avoid promising uninterrupted multiplayer games across service restarts. The solo games are entirely client-side.

### Tidal Salvage · direct-launch prototype

Aim on the launch rail and steer a falling capsule through bumpers into the
marked bay. Five drops per run; bumper hits and target streaks boost your score.
Hold the on-screen arrows or use keyboard arrows. Your best stays on this device.

- [Open in Telegram](https://t.me/crustaSean_bot/clawfour?startapp=tidal-salvage)
- [Open in a browser](https://games.jpop.cloud/?game=tidal-salvage)
- Local: `http://127.0.0.1:8787/?game=tidal-salvage`. Browser proof:
  `APP_ORIGIN=http://127.0.0.1:8787 node test/tidal-salvage-browser.mjs`
  against a local Chromium CDP endpoint (default `127.0.0.1:18800`).
