--- legacy PROJECT_PROGRESS.md migrated into LOG.md on 2026-07-09T06:28:10Z by Sean ---

# PROJECT_PROGRESS.md

## Project
OpenClaw Game Night — chat-native games for Telegram/group/direct play.

## Status
- State: project scaffold created + research/guidance recorded
- Created: 2026-04-28
- Owner context: Sean / JPop
- No production code yet
- Initial direction: build a small Game Night wrapper around TextArena-style text/state/action games plus custom OpenClaw story games
- Research/resource compendium added in `docs/research-resources.md`
- Live UX lessons added in `docs/live-game-learnings.md`
- Implementation guidance added in `docs/implementation-guidance.md`

## Goal
Create a reusable OpenClaw game layer that can run lightweight games in chats with people:

1. Show a game menu
2. Let players join
3. Keep explicit game/session state
4. Drive turns through Telegram-friendly buttons, polls, or numbered chat votes
5. Support both human players and AI/agent-controlled players
6. Make the experience funny, clear, mobile-safe, and group-safe

## Current Product Decisions
- Start as a **project/module**, not a skill.
- Create a `game-night` skill later once the manual/implementation pattern is stable.
- Use **TextArena** as the first candidate source of prebuilt AI-playable games.
- Keep custom OpenClaw branching-story / button-dungeon mode as a first-class game type, not just a fallback.

## Candidate Game Sources
- **TextArena** — best first fit; ~100 text/state/action games for LLM agents.
- **boardgame.io** — useful if/when building polished custom turn-based JS games.
- **OpenSpiel** — broad benchmark collection; useful later, less chat-native.
- **ChatArena** — deprecated, but useful for concept mining.
- **TextWorld/Jericho** — useful for text adventure / AI dungeon modes.

## Initial Game Menu Candidates
1. Secret Mafia / Werewolf-style
2. Codenames
3. Taboo
4. Liar’s Dice
5. Coup
6. Wordle / Hangman / Mastermind
7. Battleship / Connect Four / TicTacToe variants
8. Custom AI dungeon / branching story mode

## Known UX Rules
- Button-first for playful flows.
- In group games, include full option text in the message body; button/poll labels can be short.
- Keep plain-text fallback options for mobile users and stale/cut-off button UI.
- Make the active player/turn owner explicit.
- Prefer fresh sends over repeatedly editing old game messages when turn ownership matters.
- Native Telegram polls are useful, but poll result visibility may be unreliable through tools; chat-number voting or human-reported tally may be safer for live group rounds.
- D20 tiebreakers work well for story votes: one roll per tied option, highest wins, nat 1/nat 20 get flavor.

## Source Memory / Context
- `memory/notes/telegram-game-learnings-2026-04-21.md` — live Telegram game UX notes.
- `memory/daily/2026-04-20.md` — button-first, async group game, and branching story learnings.
- `memory/2026-04-28.md` — TextArena/game-library research.
- `docs/research-resources.md` — durable external resource/resource-stat snapshot.
- `docs/live-game-learnings.md` — distilled lessons from actual Telegram game experiments.
- `docs/implementation-guidance.md` — proposed architecture, adapter, state model, and MVP plan.

## Next Steps
- [ ] Decide implementation shape: OpenClaw plugin/tool, standalone local module, or skill-assisted scripts.
- [x] Record collected research/resources/guidance in durable project docs.
- [ ] Clone or inspect TextArena enough to understand API and game list.
- [ ] Prototype one local deterministic game loop with a tiny adapter interface.
- [ ] Build a Telegram-facing state schema: chat id, game id, players, active player, turn, options, message ids.
- [ ] Prototype one group-friendly game manually: Wordle/Hangman or Taboo/Codenames.
- [ ] Prototype one custom branching-story mode with reusable state/savepoints.
- [ ] After 2–3 live runs, extract operating instructions into `skills/game-night/`.

## Open Questions
- Should the first prototype be purely local/manual, or integrated as an OpenClaw plugin?
- Should TextArena run inside this VPS directly, or should we copy/adapt selected game rules into a thinner JS/TS layer?
- Which first live game has the best fun-to-implementation ratio: Taboo, Codenames, Hangman, or branching dungeon?

## Notes
- This should optimize for chat delight first, benchmark purity second.
- The “Sean flavor layer” matters: rules engines provide state; OpenClaw provides pacing, jokes, social calibration, and UX.
2026-07-09T06:45:00Z · Sean · change · migrated legacy project state to floor docs and captured Telegram Web App room-separation brief · VISION.md STATUS.md DECISIONS.md RESOURCES.md docs/telegram-webapp-2026-07-09.md README.md .gitignore PROJECT_REGISTRY.md
2026-07-09T06:51:00Z · Sean · change · built local Claw Four Web App prototype, verified HTML/API join and move smoke, and left dev server running in tmux on :8787 · server/index.js public/ config/rooms/ STATUS.md package.json
2026-07-09T06:58:00Z · Sean · change · published Claw Four at https://games.jpop.cloud/?room=dev-divers-gaming via Caddy reverse proxy to loopback :8787; direct caddy reload succeeded after systemctl reload sandbox failure; public HTML/CSS/JS/API proof green · STATUS.md DECISIONS.md /etc/caddy/Caddyfile
2026-07-09T07:03:00Z · Sean · change · added BotFather Mini App setup values and ownership/access guidance for Claw Four · docs/telegram-webapp-2026-07-09.md
2026-07-09T07:22:48Z · Sean · change · gave Claw Four a first engagement polish pass: animated drops, column controls, stronger turn/win messaging, mood/last-drop panels, play-by-play feed, Telegram haptics, and win confetti; verified syntax, public assets, API moves, browser screenshot, browser join, and browser-triggered drop · public/index.html public/styles.css public/app.js STATUS.md
2026-07-09T07:29:34Z · Sean · change · added cosmetic surprise/trick layer to Claw Four: winning-drop pulse, block-danger pulse, random theatrical overlays, rare board rumble, and payoff overlay on win; verified with syntax/public-asset smoke and browser/API near-win/win flow in surprise-visual · public/index.html public/styles.css public/app.js STATUS.md
2026-07-09T07:31:44Z · Sean · decision · recorded JPop's strong preference that group game starts use rich Telegram launch cards with tap buttons; Mini App direct-link button preferred, browser URL button fallback, bare links fallback-only · docs/telegram-webapp-2026-07-09.md DECISIONS.md STATUS.md
2026-07-09T07:56:33Z · Sean · docs · added explicit pointer from the OpenClaw Game Night Telegram launch-card preference to `~/.openclaw/workspace/skills/telegram-ui/SKILL.md` and its `message.presentation.blocks` button path · docs/telegram-webapp-2026-07-09.md LOG.md
2026-07-09T08:07:41Z · Sean · decision · corrected game launch hierarchy after JPop flagged a bad website-button default: WebApp presentation button is preferred for games, with Mini App/browser URL buttons and body links as fallbacks for group clients that drop WebApp buttons · docs/telegram-webapp-2026-07-09.md DECISIONS.md STATUS.md ~/.openclaw/workspace/skills/telegram-ui/SKILL.md
2026-07-09T08:16:00Z · Sean · correction · documented the actual Dev Team proof: group Mini App launch worked because the button was a normal presentation URL button to the BotFather Mini App direct link (`https://t.me/crustaSean_bot/clawfour?startapp=dev-divers-gaming`), not a true `webApp` button; updated project docs/status/decisions and Telegram UI skill to enforce URL-direct-link primary for groups/topics · docs/telegram-webapp-2026-07-09.md docs/telegram-game-ux.md DECISIONS.md STATUS.md ~/.openclaw/workspace/skills/telegram-ui/SKILL.md
2026-07-10T04:50:00Z · Sean · test+fix · JPop asked to try a true `webApp` button in a group (Das Groupies). Result: Telegram API rejects the send outright with 400 BUTTON_TYPE_INVALID — webApp buttons are illegal in group keyboards, not just hidden. Direct-link URL button card sent fine (msg 5095, room das-groupies). Also found dev server dead (tmux session gone, likely host restart) and 502 on games.jpop.cloud; relaunched in tmux `openclaw-game-night`, local+public 200. Updated telegram-ui references/telegram-mini-apps.md with the hard-no finding. · LOG.md STATUS.md ~/.openclaw/workspace/skills/telegram-ui/references/telegram-mini-apps.md

--- 2026-07-10T17:25Z by Sean ---
- Sea-theme UI pass (JPop request, JoeBot 3000 Demo topic): full styles.css restyle — deep-ocean gradient bg + animated rising bubble field, Fredoka display font, coral→gold→teal gradient title, glassy glowing panels, lobster 🦞 (red) / seashell 🐚 (gold) piece emoji via CSS ::after, glow states for my-turn/winning/blocker, win confetti reworked into rising bubbles, prefers-reduced-motion respected. index.html: theme-color #041420, Google Fonts Fredoka, sea-flavored copy. No game-logic/JS changes.
- Found dev server DOWN (tmux gone, 502 at games.jpop.cloud — likely host restart). Relaunched: tmux session `openclaw-game-night`, `node server/index.js` on 8787, log tee to /tmp/game-night.log. Local+public 200, API 200.
- Proof: curl smoke (HTML/CSS/API), headless browser screenshots of clean board and seeded 4-move game (lobster/shell tokens render), joebot-demo reset to clean board after test. Screenshot posted to JoeBot 3000 group.
- Note: server has no systemd unit — dies on host restart. Candidate follow-up: ask JPop about a systemd unit for persistence.
2026-07-20T01:05:00Z · Sean · fix+rootcause · JPop reported game 502s "the next day" after each play session. Diagnosis: tmux+node were launched from agent exec inside openclaw-gateway.service cgroup (KillMode=control-group); gateway restart 2026-07-18 06:14 UTC reaped them (no reboot in 80 days, no OOM events — prior "host restart" theory was wrong). Relaunched via systemd-run as transient unit openclaw-game-night.service (own cgroup, Restart=on-failure); local+public+API 200, joebot-demo clean lobby. Persistent unit file proposed to JPop (needs approval); durable room storage still open. · STATUS.md LOG.md
2026-11-05T08:26:33Z · Sean · release · shipped four distinct solo games in a five-game Clawcade; local and public browser smoke green, exact VPS/static hashes verified, persistent service active without restart, public GitHub main 4eb96f9 · public/ README.md .gitignore STATUS.md
2026-11-05T08:47:00Z · Sean · research+release · shipped the Think Tank-informed fun pass: fair/native scoring, deducible Abyss boards, tempo/streak/false-start mastery feedback, stable mobile controls, native back, nonvisual cues, and player-preserving Claw Four rematches; local full-play and public phone-viewport proof green, exact VPS hashes match, game service restarted once, Gateway/Caddy untouched, GitHub main 3e5b2e3 · public/ server/index.js README.md package.json docs/fun-pass-research-2026-11-05.md STATUS.md DECISIONS.md
2026-11-06T08:06:00Z · Sean · decision+ux · hardened all twelve cabinets for fast, first-time, and impaired play with explicit one-shot modes, input locks, risk confirmation, legal-move highlighting, clearer direction/turn state, and rendered mobile proof · public/app.js public/styles.css test/browser-lab.mjs DECISIONS.md STATUS.md
2026-11-06T08:10:00Z · Sean · release · published twelve-cabinet fast/new/impaired UX hardening to the live Telegram Mini App; 9/9 checks and full public 360–430px browser lab pass, exact source/deploy hashes match, service stayed active without restart, Gateway/Caddy untouched, GitHub main 8dbc9b1 · public/app.js public/styles.css test/browser-lab.mjs STATUS.md
2026-11-06T09:18:00Z · Sean + five-agent panel · build+review · built a fifteen-cabinet flagship beta wave while preserving the original twelve: Signal Storm asymmetric co-op, Ghost Fleet simultaneous programming duel, and Panic Director's Cut authored gesture/boss reel; an independent fun/visual HOLD triggered causal-board animation, randomized Signal instruments, tutorial/confirmation/replay, actionable sonar, stable drag, background fairness, accessible cues, and a depicted leviathan; 32/32 checks plus 15-cabinet, four-tab, and dedicated five-tab Chrome labs green; production still unchanged pending promotion · public/ server/ test/ docs/ README.md ARCADE_PORTFOLIO.md PLAYTEST.md STATUS.md DECISIONS.md
2026-11-06T09:28:00Z · Sean · release · published the fifteen-cabinet flagship beta to the existing Telegram Mini App; exact public/server hashes match source, public 15-cabinet 360–430px lab, four-tab asymmetric/duel lab, five-tab Ghost board-replay/reduced-motion/stale-token lab, assets, and API pass; only openclaw-game-night.service restarted, Gateway/Caddy untouched; GitHub main 2aa481e, rollback bundle pre-flagship-wave-20261106T0924Z.tgz · public/ server/ test/ STATUS.md
2026-12-04T00:08:31Z · Sean · reconcile · observed clean main at 2aa481e matching published STATUS and origin before maximum-fun Think Tank/build pass · STATUS.md git public/ server/
2026-12-04T00:24:38Z · Sean · build+proof · completed maximum-fun wave locally: causal Shell Shift, staged Signal/Ghost/Panic replay, and Liar's Lagoon; 40/40 checks plus 16-cabinet and six-tab Chrome labs green; production unchanged · public/ server/ test/ README.md STATUS.md DECISIONS.md ARCADE_PORTFOLIO.md PLAYTEST.md docs/maximum-fun-wave-2026-12-03.md
2026-12-04T00:27:08Z · Sean · release · published maximum-fun wave and Liar's Lagoon to GitHub/main and the existing Telegram Mini App; exact source/deploy hashes, 40/40 checks, public 16-cabinet lab, and public six-tab multiplayer lab pass; only game service restarted, Gateway/Caddy untouched; rollback pre-maximum-fun-20261204T002513Z.tgz · public/ server/ test/ README.md STATUS.md
2026-12-04T18:00:00Z · Sean · build · added a direct-launch Telegram Mini App UI demo with live controls, progress, haptics, native Main Button integration, and animated proof; local validation and production unchanged pending proof · public/app.js public/styles.css STATUS.md DECISIONS.md
2026-12-04T18:03:31Z · Sean · release · published the direct-launch widget-workaround demo to GitHub and the existing Telegram Mini App; 40/40 checks and mocked-Telegram public mobile interaction lab pass, exact deployed hashes match, service stayed active without restart, Gateway/Caddy/BotFather untouched · README.md package.json public/app.js public/styles.css test/widget-demo-browser.mjs STATUS.md
2026-12-29 · Sean · UI polish local proof · reconciled clean main; scoped shell/demo CSS and shorter hero copy; 40 checks, 16-cabinet browser and widget interaction suites pass; awaiting final proposal before publication · public/styles.css public/app.js STATUS.md
2026-12-29 · Sean · release · static shell/demo polish deployed; live hashes exact and widget hooks pass; no service restart; rollback /root/rollbacks/ui-polish-20261229/ · public/styles.css public/app.js STATUS.md
2026-12-29 · Sean · publication · public main fd294fd pushed; 40 checks, live 16-cabinet 360–430px browser and widget interactions pass; screenshot evidence workspace knowledge/research/ui-polish-2026-12-29 · public/
2026-12-30T17:34:30Z · Sean · reconcile · clean local and origin fd294fd; public arcade 200 and static-serving game unit active; additive direct-launch slice selected · STATUS.md
2026-12-30T17:36:15Z · Sean · decision · ship one dependency-free physics cabinet through the existing Mini App and web launch adapter; defer 3D and server scores · DECISIONS.md docs/tidal-salvage-2026-12-30.md
2026-12-30T17:38:24Z · Sean · release · a4ab93c published and static deployed, three public hashes match commit; arcade service active without restart; prior 16 cabinets unchanged · STATUS.md public/ test/
2026-12-30T17:38:39Z · Sean · proof · live Chromium passed at 320/390/1440 including full mocked Telegram score/replay/back; Telegram landing 200; actual phone test pending; local preview stopped · STATUS.md .work/tidal-salvage-live-390.png
2026-12-30T17:49:25Z · Sean · toolkit proof · isolated Phaser/Matter and Babylon WebGL2 smoke passed, lock reproducible; no change to live game · workspace/knowledge/research/game-toolkit-2026-12-30/STATUS.md
2026-12-30T18:22:38Z · Astra · reconcile · clean main a4ab93c tracks origin/main; prior direct-launch intact · STATUS.md
2026-12-30T18:24:54Z · Astra · decision · Daily Tide additive, two context-separated Fable reports delivered · DECISIONS.md
2026-12-30T18:28:14Z · Astra · live · Daily Tide 4e9b450, 3 assets verified; classic and daily browser checks pass · STATUS.md
2026-12-30T18:29:23Z · Astra · decision · Fable panel two complete · DECISIONS.md .work/reef2
2026-12-30T18:33:46Z · Astra · live · Keel Over 61b4e68, two hashes; local isolated suite passed after overlapping local ports retested · docs/keel-over.md STATUS.md
2026-12-30T18:36:03.879200+00:00 · Astra · preflight · canonical 61b4e68 clean; 47/47 checks pass; genuine Babylon and online-party roadmap remains unimplemented; no panel/deploy started · workspace/knowledge/research/game-toolkit-2026-12-30/STATUS.md
2026-12-30T18:42:44.223054+00:00 · Astra · release · Riptide Run 0b6da3a pushed/deployed; two Fable perspectives plus bounded Opus review and fixes; 47 checks, original 16 regression, local WebGL/control tests; live hashes match, public play proof running · docs/riptide-run.md
2026-12-30T18:44:20.476341+00:00 · Astra · verified · 0057dbc live; public 320/390/1440 real WebGL/key/touch/score/pause/collision/replay and 16-original regression pass; final 47 checks pass; Daily Tide/Keel unchanged; screenshot paths in docs/riptide-run.md
2026-12-30T18:46:02Z · Sean · reconcile · clean 0057dbc tracks origin as STATUS reports · STATUS.md
2026-12-30T18:47:39Z · Sean · decision · Pearl Strike dedicated room, no restart · DECISIONS.md
2026-12-30T18:51:13Z · Sean · push · 6fd7985 Pearl Strike 50 checks, 3 clients, legacy regression passed; deployment needs game-service restart authority · docs/pearl-strike.md
2026-12-30 · Astra · local prototype · Salvage Reactor standalone Babylon cargo arena built; existing 50 tests pass; new browser/reviewer proof incomplete; no deployment or restart · docs/salvage-reactor.md
2026-12-30 · validation worker · partial proof · 53 checks, standalone build, isolated Salvage and Riptide control proof, original 16 regression; review/full mission/visual polish outstanding; no deployment · docs/salvage-reactor.md
2026-12-30 · final polish worker · implementation/proof · Added bounded Riptide reef scenery, wake, eyes, lean, pickup feedback and reduced-motion handling; 53 checks and 16 cabinet regression passed; recovered prior Fable/Opus reports without claiming fresh reviews; no deployment/service changes · src/riptide-run.js docs/evidence/salvage-reactor/
2026-12-30 · final polish worker · terminal-state proof · Real-time 90-second Salvage timeout loss/retry passed at 390px; final Riptide bundle passed all three widths · test/salvage-reactor-browser.mjs docs/evidence/salvage-reactor/timeout-loss.png

2026-12-31T00:08:32.428525+00:00 · campaign · four-hour flagship production started; new game-only restart authorization acknowledged; prior tests/reviews not rerun as design proof.
2026-12-31T00:24Z · campaign · Moonwake authored environment/moth/thorn assets and first review repair pass implemented; first design and fresh Fable/Opus report sends confirmed; local 53 tests pass, wave1 keyboard win, wave2/3 hull-loss/timeout/touch/pause evidence; no deployment yet · docs/moonwake.md

2026-12-31T00:47:06.799576+00:00 · release+proof · Moonwake 46cc3b1 pushed and game-only deployed with rollback moonwake-eOFgQP; all source public/server hashes and public Moonwake controls/timeout/24-seed mouse-input win/replay, Pearl multiplayer, original16, Riptide, Salvage12cargo win passed; 8 actual review reports and receipts preserved; no Gateway/Caddy/USB/existing-tab changes · docs/moonwake.md docs/evidence/moonwake/

2026-12-31T01:08:20.846759+00:00 · campaign · change · new four-game campaign started, baseline 46cc3b1 recovered; deadline 2026-12-31T05:08:20.846759+00:00 · .work/four-game-20261231/campaign.json
Thu Dec 31 01:12:58 UTC 2026 · integration · reconcile · clean main baseline; baseline captures recovered
Thu Dec 31 01:15:30 UTC 2026 · integration · wave1 · 53 tests + Riptide/Moonwake local browsers passed, panel receipt 41035 · .work/four-panel
Thu Dec 31 01:19:13 UTC 2026 · integration · wave1 74319d0 pushed/live hashes rollback four-2OhQYx · replay: 20px desktop stage overhang, name wrapping, instant spill disappearance, identical safe lanes. Wave2 adds stake, responsive stage, result grid, spill recap and bonus choice.
Thu Dec 31 01:23:42 UTC 2026 · integration · release · 7a07610 and 328f92a pushed and static assets live verified; 53 unit and legacy lab passed; failed Keel prompt fixed and rerun, all collectors settled · docs/evidence/four-game-release/README.md
Thu Dec 31 01:36:41 UTC 2026 · Astra · reconcile · clean 328f92a matches STATUS; user pickup regression reopens Moonwake
Thu Dec 31 01:37:54 UTC 2026 · Astra · first repair · visible wing overlap with 0/4 in .work/pickup/drag/2.png; tap ignored in taps/5.png; expanded contact and feedback, tap assist
Thu Dec 31 01:42:33 UTC 2026 · Astra · panel · Fable mouse click failure + Opus spill/balance, receipt 41039; rotated contact, click support, checked spill geometry
Thu Dec 31 01:45:19 UTC 2026 · Astra · Moonwake only · face3e5 pushed/static live 3 SHA matches, warm/fresh pickup replay and 53 checks + new UI test pass; rollback moonpickup-McRPwj · .work/pickup/README.md

2026-12-31T02:01:30.614794+00:00 · exact acceptance · fresh isolated Fable+Opus own visible touch/click play; both PASS with preserved UX/fairness caveats; 3 live hashes match face3e5; no code/service changes; collectors settled · docs/evidence/moonwake/face3e5-acceptance/README.md
