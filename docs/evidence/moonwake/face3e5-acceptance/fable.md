RUN 27f50d1f6dfa45b3ac1480a3e5e25717
SEAT fable

# Moonwake exact-build acceptance — seat fable (first-run discoverability, pickup comprehension, fairness)

## Verdict

**PASS with findings.** On the exact face3e5 build, pickup, carry, bank, score, end screens and replay all worked from the visible instructions alone, on touch (Chromium and WebKit emulation) and desktop (WebKit). Full-bag spills happened honestly, twice. Nothing I saw blocks acceptance, but two findings affect first-run feel: tap-to-fly routes straight through thorns (F1), and touch "drag to steer" does not follow the finger (F2).

This is emulated-browser evidence judged from still screenshots. It is not physical-phone proof and not proof that people find it fun.

## Build identity

- Window: 2026-12-31T01:49:48Z to 01:54:07Z (host clock), ahead of the 02:19:00Z deadline.
- Repo HEAD of /Users/Sean/projects/openclaw-game-night: face3e5b6b0b996404d14f588896556483668c69 (matches expected).
- Public assets, hashed by curl and again in-browser from the response bodies in all three sessions:

| Asset | URL | sha256 | Expected |
|---|---|---|---|
| HTML | https://games.jpop.cloud/moonwake.html | aabeebacb74d38694bd8e512656edadcdc4e3962f1f35f9c96200659ddbffe95 | match |
| JS | /games/moonwake/moonwake.js?v=wing3 | f5fa267510fdb793179e5d579613ca052a734906e1576cf4db6afb8e0c7dc858 | match |
| CSS | /games/moonwake/moonwake.css?v=wing3 | f3db2ae764839c9acf7cfca37557e11408c5b22cacece2c61786515940a5beab | match |

- Images loaded (not part of the expected set): moth.webp d56a3625…, lantern.webp 62fa8e4e…, thorn.webp 216106c7…, glasshouse.webp efd7cdd1….
- No page errors or console errors in any session.

## Method

- Isolated headless Playwright browsers from .work/pickup/node_modules/playwright, driven by my own harness (fable-evidence/harness.cjs, an HTTP command server; c.sh is the client). It only sends touch, mouse and key input and takes screenshots. No game state, clock or telemetry was read or injected; the only page evaluation was reading navigator.userAgent.
- Every coordinate was picked by me from my own screenshot of that session and converted from image pixels to CSS pixels. I did not read play.cjs, earlier reports, or other seats' captures.
- I did not read the game source at any point. The downloaded copies in fable-evidence/assets/ were hashed only; the HTML was grepped for src/href to find the asset URLs.
- The round clock is 40 seconds real time, so inputs were sent in batches of 4 to 6 taps chosen from the latest capture, with a screenshot after each.

| Session | Engine | Viewport | Input | Input log |
|---|---|---|---|---|
| T | Chromium 161.0.8219.4 headless | 390x844, DPR 2, hasTouch, isMobile | touchscreen taps; CDP touch drag | inputs-chromium-touch.jsonl (36 lines) |
| D | WebKit 27.2 headless | 1280x800 | mouse clicks, mouse drag, ArrowUp, Space | inputs-webkit-desktop.jsonl (26 lines) |
| W | WebKit 27.2 headless | 390x844, DPR 2, hasTouch | touchscreen taps | inputs-webkit-touch.jsonl (13 lines) |

All paths below are under .work/moonwake-face3e5-acceptance/fable-evidence/. There are 63 PNG captures; captures.sha256 lists their hashes. The input logs hold every command with a UTC timestamp.

## What happened

### Session T — Chromium touch (played first, blind)

Run 1:
1. t01-load: intro card. It states the whole loop: "Two blooms. Twenty-four moonseeds before dawn. Carry up to four. Return them to the lantern. Thorns spill your cargo. A dash slips through." plus "Tap a gold seed, then the lantern · or drag".
2. Tap "Take flight" (195,480) → t02-started: HUD shows DAWN IN 40, BANKED 0/24, WINGS ✦✦✦, CARRYING 0/4, a DASH button and the prompt "Tap gold seeds · Bank at lantern". Twelve gold seeds, five thorns, moth at the sanctuary.
3. Taps on four seeds (224,444) (176,397) (115,416) (76,389) → t03 shows "+1 SEED" and "CARRYING 1/4 · 100 pts"; t07-lantern shows "FULL 4/4 · 680 pts" and the prompt "FULL · Return to the lantern".
4. Tap lantern (195,485) → t08-afterbank: BANKED 4/24, 680 POINTS, carrying 0/4.
5. Taps on (256,355) (300,412) (311,286) (259,248) (200,280) → t10: "Spilled 1 · Wing torn!", wings 2. t13: FULL 4/4 680 pts. t14, about a second later: "Spilled 4 · Wing torn!", wings 1, carrying 0/4, four seeds back on the field.
6. t15-now: end card "Wings torn by thorns. 4 of 24 seeds restored · 680 points. Dash through danger. Bank before risking another seed." BEST 680. The third wing went while the moth sat idle in the field for a few seconds.

Run 2 (replay):
7. Tap "Fly again" (195,469) → t16-replay: clean reset to 40 / 0 of 24 / three wings / 0 points, BEST 680 kept.
8. Touch drag from the moth through four seeds, (144,485)→(118,418)→(68,366)→(131,336)→(174,399) → t17-drag-1..4, t18-dragend-held: two seeds collected, then the moth ended in the top-left corner, away from the finger. See F2.
9. Tap seed (219,443), tap lantern, tap DASH (330,552) → t22-afterdash: "Banked 1 · +100 points", wings 2, DASH button showing a "0.7 s" cooldown.
10. Taps (219,443) (210,348) (184,330) (259,342), then lantern → t28-bank4: "Banked 4 · +680 points" with a "+680 · +4s" floater; BANKED 5/24, 780 points.
11. t30-dawn-end: end card "Dawn found you. 5 of 24 seeds restored · 780 points. Bring smaller loads home sooner. Keep moving." BEST 780.

### Session D — WebKit desktop

1. d01-load: same intro; copy switches to "Click a gold seed, then the lantern · or drag". d02-started: DASH button is labelled SPACE.
2. ArrowUp held 350 ms → d03: the moth moved, and "Wing torn. Dash through the next sweep." appeared with wings 2 and an empty bag. The clock read 31, so the moth had also idled about 9 seconds at the sanctuary edge first.
3. Clicks (636,585) (550,522) (446,544) (378,510) → d07: FULL 4/4 680 pts.
4. Click a fifth seed (478,419) while full → d08/d09: the moth flies there, the bag stays 4/4 and the prompt stays "FULL · Return to the lantern". The seed is visible again in d11, so it was not consumed.
5. Click lantern (583,645) → d10/d11: "Banked 4 · +680 points", "+680 · +4s", BANKED 4/24. Space → DASH button greys out with a "1.7 s" cooldown.
6. Click pause (1149,30) → d13: "Flight paused — tap ▶ to resume" with a "Resume flight ▶" panel. d14, 2.5 s later, still shows DAWN IN 9. Click again → d15 resumed.
7. Mouse drag (581,693)→(680,600)→(766,539) → d16: moth arrives at the pointer and picks up a seed (1/4, 100 pts). Click lantern → d17: "Banked 1 · +100 points", "+100 · +1s".
8. d18-end: "Dawn found you. 5 of 24 · 780 points." This equals the Chromium run 2 total by coincidence (680 + 100 in both); the browsers are separate contexts with no shared storage.
9. Click "Fly again" (583,519) → d19-replay: clean reset.

### Session W — WebKit touch

1. w01/w02: renders the same as Chromium. The starting seed and thorn layout is identical to Chromium run 1 and the replay, so the opening is deterministic.
2. Taps (115,416) (76,389) (176,397) (224,444) → w05: carrying 2/4 (240 pts) with wings already 2; w06: FULL 4/4 680 pts just above the sanctuary dome.
3. Tap lantern (195,485) → w07: "Spilled 4 · Wing torn!", wings 1, BANKED 0/24, moth inside the sanctuary with the four seeds scattered near the entrance. The full bag was lost on the last leg home.
4. Tap DASH (330,552) → w08: cooldown "1.7 s". w09-final captured before shutdown. I did not play this session to its end screen.

## Charter assessment

### First-run discoverability — good

- The intro card and the in-game prompt were enough to play correctly on the first attempt with no source knowledge. My first five inputs produced a full bag and a 680-point bank.
- The prompt bar tracks state well: "Tap gold seeds · Bank at lantern" → "Carrying 3/4 · Lantern to bank" → "FULL · Return to the lantern" → "Banked 4 · +680 points" → "Spilled 4 · Wing torn!". The sanctuary label changes to "RETURN LIGHT" while carrying.
- Copy adapts to the input device (Tap/Click, DASH TAP/SPACE).
- The end cards give different, relevant advice for the two ways to lose.
- Gaps: nothing on screen says the clock gains time on a bank until you see the "+4s" floater, and "Four seeds banked together earn a generous bonus" sits in small text below the playfield.

### Visible pickup comprehension — good

- Each pickup shows a "+1 SEED" floater at the moth, and the CARRYING panel updates count and at-risk points (100 / 240 / 420 / 680), turning into a highlighted "FULL" state at four.
- Banking shows the count, points and time bonus at the lantern and updates BANKED, the progress bar and the points line.
- Spilled seeds visibly return to the field and can be collected again.
- A fifth seed is refused when full, and the seed stays. I saw no distinct "bag full" reaction to that tap in stills beyond the standing FULL prompt; a brief animation between my frames could have been missed.

### Fairness — acceptable, with a real first-run sting

- Scoring was consistent across every bank I saw: 1 seed = 100 (+1s), 4 seeds = 680 (+4s). Risk and reward are shown before you commit.
- The deterministic opening layout makes the game learnable.
- Thorn hits always produced a clear message and a wings change. I never saw a hit without a nearby thorn in the frame.

## Findings

- **F1 (medium, fairness/first-run): tap-to-fly goes straight through thorns, and a thorn patrols the sanctuary mouth.** Following the primary instruction ("tap a gold seed, then the lantern") cost me wings in every session: run 1 ended on wings at 4 of 24 after about 30 seconds; in WebKit touch a full 680-point bag was spilled on the final approach to the lantern (w06 → w07). A wing was also lost with an empty bag near the sanctuary edge on desktop (d03). The game does explain the counter (dash), and spilled seeds are recoverable, so this reads as intended difficulty, but a first-time tapper will likely lose a wing or a full bag before learning to dash. Batched input meant I could not time thorns the way a person could, so this overstates the hit rate for an attentive player.
- **F2 (low-medium, discoverability): touch "drag to steer" is not follow-the-finger.** In t17/t18 the moth tracked roughly toward the finger at first, then kept flying to the top-left corner while the finger was elsewhere; a faint ring stayed at the touch-down point. My inference from four frames is a joystick anchored where the touch began. The instructions say only "drag to steer". Mouse drag on desktop did bring the moth to the pointer (d16), though that single short drag fits either model.
- **F3 (low): the +time-on-bank rule and the four-seed bonus are under-signposted** (see discoverability gaps).
- **F4 (info): the clock starts as soon as "Take flight" is pressed**, before any input; d03 and t03 both show 31 after about 9 seconds of looking.

## Not verified / limitations

- No physical phone, no real Safari or Chrome on iOS/Android, no Telegram in-app webview. WebKit here is Playwright's desktop build with a Mac user agent and touch emulation.
- No audio (Sound: off was never toggled), no haptics, no Motion toggle, no ARCADE back link, no orientation change, no keyboard WASD beyond one ArrowUp press.
- Dash was triggered and its cooldown seen, but I never deliberately dashed through a thorn, so "a dash slips through" is unconfirmed.
- Whether the sanctuary is a safe zone, and whether there is any invulnerability after a hit, is unknown.
- I never banked more than 5 of 24, so the win condition, the second bloom and any win screen were not seen.
- BEST persisted across a replay within one page session; persistence across a reload was not tested.
- Touch drag in WebKit was not tested (the harness only drives touch drags through Chromium's CDP).
- Frame-by-frame animation, input latency and frame rate cannot be judged from stills.
- Project files were not modified; everything I wrote is in fable-evidence/ and this report.

END 63910c1b4e58428b9de37592f747a267
