RUN 27f50d1f6dfa45b3ac1480a3e5e25717
SEAT opus

# Moonwake face3e5 exact-build acceptance — Opus seat
Charter: collision / input / viewport / replay regression.

## Verdict
**PASS, with minor findings.** The public build matches face3e5 byte for byte. In both engines I tested, pickup, carry, the full-bag cap, thorn spill, bank, score, best, both endings and replay worked with on-screen taps and clicks. I chose every input from my own screenshots. I hit no console errors and no blocking defects. Findings are listed at the end; none blocks release.

## Build identity
- Run window: 2026-12-31T01:49:46Z – 01:57:24Z (UTC). HTML `date:` header 2026-12-31T01:49:47Z.
- URL: https://games.jpop.cloud/moonwake.html. Assets as referenced by the page: `/games/moonwake/moonwake.js?v=wing3`, `/games/moonwake/moonwake.css?v=wing3`.
- Public sha256 (fetched files are saved in `opus-evidence/assets/`):
  - HTML `aabeebacb74d38694bd8e512656edadcdc4e3962f1f35f9c96200659ddbffe95` — matches expected
  - JS `f5fa267510fdb793179e5d579613ca052a734906e1576cf4db6afb8e0c7dc858` — matches expected
  - CSS `f3db2ae764839c9acf7cfca37557e11408c5b22cacece2c61786515940a5beab` — matches expected
- Local repo HEAD = `face3e5b6b0b996404d14f588896556483668c69`. `git show HEAD:` for public/moonwake.html, public/games/moonwake/moonwake.js and moonwake.css gives identical hashes, so public == face3e5. Working tree is clean.

## Method
- I wrote my own stdin-driven Playwright harness: `opus-evidence/harness/h.cjs`, using the installed `.work/pickup/node_modules/playwright`. It takes one command per line: tap / click / CDP touch-drag / mouse-drag / key / shot. I did not copy or read play.cjs, prior reports or prior captures.
- I picked every coordinate from my own screenshot of the moment and inspected every capture image before choosing the next input. There was no `window.moonwake` read, no state or clock injection, and no telemetry-guided pathing. The page's `window.moonwake` getter exists, but I never used it.
- My loop has 4–8 s of latency between turns, so from mid-run 2 onward I used the game's own on-screen pause button (Ⅱ/▶) between steps. Source later showed that pause and resume clear the fly-to target. I account for that in the findings.
- Source was read only after play, for corroboration.

## Engines and viewports
| Tag | Engine | Viewport | Input |
|---|---|---|---|
| cm | Chromium 161.0.8219.4 headless, isMobile + hasTouch | 390×844 portrait phone | `touchscreen.tap`, CDP touch drag |
| wd | WebKit 27.2 headless | 1280×800 desktop | mouse click, mouse press-drag, Space key |
| cl/cl2/cl3 | Chromium 161 mobile touch | 844×390 landscape phone | touch tap |

Console and page errors: none in any log (`harness/*.log`).

## What I did and saw (captures in `opus-evidence/caps/`)
### Chromium portrait touch (cm-*)
1. **Boot** (`cm-001-boot`): visible instructions: "Two blooms. Twenty-four moonseeds before dawn. Carry up to four… Thorns spill your cargo. A dash slips through." Tapped **Take flight** at (194,480).
2. **Run 1 started** (`cm-002`): 40 s, 0/24, 3 wings, moth at sanctuary.
3. **Pickup by tap**: tapped seed (225,445). `cm-003`: "+1 SEED", Carrying 1/4, 100 pts. Then (299,411) → 2/4, 240 pts (`cm-004`). Then (311,286) → 3/4, 420 pts (`cm-005`).
4. **Passive hit and spill while idle**: in the ~6 s gap before my next tap, the moth sat at the upper right and patrolling thorns hit it. `cm-006` shows wings 3→1 and carry 3→2, with spilled seeds back on the field. A real thorn hit and spill, though not one I steered into on purpose.
5. **Re-pickup to full**: tapped (258,248) then (199,281). `cm-007` 3/4, then `cm-008` **FULL 4/4, 680 pts**, toast "FULL · Return to the lantern".
6. **Bank**: tapped the lantern (195,490). `cm-009`: **Banked 4/24, 680 POINTS**, carry 0/4.
7. **Touch drag + DASH**: CDP touch drag (195,520)→(134,330), then DASH tap. `cm-010/011/012` show the run had **already ended**: "Wings torn by thorns. 4 of 24 seeds restored · 680 points", BEST 680. The final hit happened during my latency gap after banking, so run 1's drag/dash inputs landed on the end overlay. Drag steering was proven later in WebKit.
8. **Replay**: tapped **Fly again** (194,469), then pause. `cm-013`: fresh run with 40 s, 0/24, 3 wings, 0 points, BEST 680 kept, and a different seed layout.
9. **Run 2** in pause-step mode: tapped seeds → 1/4 (`cm-014`), 2/4 (`cm-015`), **FULL 4/4 with 3 wings** (`cm-016`).
10. **Honest full-bag + spill attempt**: tapped a 5th seed (205,278). On the way a thorn hit: `cm-017` shows a red flash, wings 3→2, **carry 4→0, all spilled**, and new seeds scattered nearby.
11. Re-collected spilled seeds → 2/4 (`cm-018`), FULL 4/4 (`cm-019`).
12. Tapped a seed past a thorn and pressed DASH 120 ms later. `cm-020`: toast "**Spilled 4 · Wing torn!**", wings 1, DASH cooldown "1.8 s". The thorn reached the moth before the dash took effect.
13. Flew to the lantern, re-tapping after each pause (`cm-021…026`). A seed was picked up in passing (2/4). `cm-027`: **Banked 2/24, "+240 · +2s"**, 240 POINTS, dawn 28→29.
14. **Idle-in-sanctuary test**: resumed and left the moth alone. At 10 s (`cm-028`) it is alive at the sanctuary with 1 wing. At 20 s (`cm-029`) the run had ended: "Wings torn by thorns · 2 of 24 · 240 points", BEST stays 680 (correct, not overwritten by the lower score). `cm-030` is the same.

### WebKit desktop mouse + keyboard (wd-*)
1. Boot (`wd-001`): copy reads "**Click** a gold seed" (pointer-specific wording works). Clicked **Take flight**, then the pause button (`wd-002`).
2. Mouse pickup → 1/4 (`wd-004`).
3. **Space-key dash through a thorn**: clicked a seed past a thorn and pressed Space. `wd-005` shows the moth overlapping the thorn sprite mid-dash with **3 wings intact**, then +1 SEED. `wd-006` shows 2/4 and dash cooldown counting.
4. Pickups → 3/4 (`wd-008`), **FULL 4/4, 680 pts, 3 wings** (`wd-009`).
5. **Full-bag refusal**: clicked a seed right next to the moth. In `wd-010` and `wd-011` the moth overlaps that seed, the seed **stays on the field**, and carry holds at **FULL 4/4**. The same happens in `wd-014` with another seed under the moth.
6. Dashed off (Space). The moth then hovered in place until I clicked the lantern again (`wd-013/014`), explained under Findings.
7. First lantern approach stopped just above the lantern without banking (`wd-017`). Clicking lower in the sanctuary banked: `wd-018` **4/24, "+680 · +4s"**, dawn 31→34.
8. **Mouse press-drag** from sanctuary toward a seed: the moth followed the drag upward (`wd-019`). A thorn lingering at the sanctuary entrance hit it: wings 3→2, red flash, nothing spilled (empty bag).
9. Left idle about 34 s: `wd-020` "**Dawn found you.** 4 of 24 seeds restored · 680 points · Bring smaller loads home sooner." This is the timer ending, separate from the thorn ending.
10. **Replay**: clicked **Fly again**. `wd-021`: fresh 40 s, 0/24, 3 wings, 0/4, new layout.

### Chromium landscape phone 844×390 (cl*)
- `cl-001`: the start card fits. The WASD / tap hint lines under the button are not shown at this height; the core instructions are.
- `cl2-001`: playfield, HUD (Dawn/Banked/Wings), CARRYING and DASH all visible, with the toast at the bottom. No clipping of seeds or thorns that I could see.
- `cl3-001`: one tap on a seed → "+1 SEED", Carrying 1/4, 100 pts.

## Source corroboration (read after play)
- Full bag: pickup requires `bag.length<4` → matches the refusal I saw.
- Payout `[0,100,240,420,680]` → matches the 100/240/420/680 stakes and the "+240", "+680" banks. Bank adds `+count` seconds, capped at 40 → matches +2s and +4s.
- Thorn hit: `dist(thorn,player)<29` when `inv<=0` → wing lost, every carried seed re-placed on the field, toast "Spilled N · Wing torn!", then `inv=2`. Dash sets `inv≥0.3` and triples speed for 0.23 s → matches the dash through a thorn and the cooldown display.
- Tap targeting: a tap snaps to the nearest active seed or the home within 55 world-px.
- `pause()` sets `aim=null` (also keys/stick) on **both** pause and resume. This explains every case where the moth "stopped" after resume (`cm-022→024`, `wd-013`, `wd-017`). It came from my pause-step method, not from dash.
- Bank radius is 53 around home (450,635). The outer thorn ring (r=245·0.78 vertical around y=365) sweeps down to y≈556, and with the 29 px hit radius it reaches y≈585. A moth halted near the top of the bank circle (y≈582+) can therefore be clipped. That fits the idle hits near the sanctuary entrance (`cm-029`, `wd-019`). A moth that finishes its tap-flight to the lantern centre (y≈635) is out of reach, which fits the 34 s idle survival in `wd-020`.

## Findings
1. **[Minor UX] Pause/resume drops the current fly-to target.** After ▶ the moth hovers until you tap again. Defensible, but a phone player who pauses mid-flight may read it as unresponsive. Repro: tap a seed, Ⅱ, ▶ → moth stops (`cm-023/024`, `wd-013`).
2. **[Design note] The sanctuary is not fully safe.** The top edge of the bank zone overlaps the outer thorn sweep. Moths parked just inside the bank radius (after a pause or a drag) were hit (`cm-029`, `wd-019`). This is consistent with the code and may be intended, but players may assume "SANCTUARY" means safe.
3. **[Design note] Thorns keep moving and hit a moth that is standing still.** Holding still is never safe outside the lantern centre. With my multi-second latency this caused unintended hits in run 1 (`cm-006`). It is not a defect, but it does make the game harsh for slow or hesitant players.
4. **[Minor viewport]** At 1280×800 desktop the POINTS/BEST strip sits below the fold. In landscape 844×390 the control-hint lines are hidden. Neither affects play.
5. No collision false positives seen: no hit without a thorn visibly at or overlapping the moth. No pickup through a full bag. No lost inputs once the game was running. No console errors.

## Limitations
- Headless Playwright with synthetic touch (Chromium CDP/touchscreen) and a synthetic mouse (WebKit). **This is not proof on a physical phone, real Safari or Telegram WebView, and not human fun proof.** Sound stayed off.
- My 4–8 s decision loop forced pause-stepping, which interacts with finding 1, and idle gaps caused extra hits. Skilled real-time play was not represented.
- I reached at most 4/24 banked in one run. I did not reach Act 2 (12 banked, faster thorns plus a sixth) or the win screen, so those are untested by me.
- `touchscreen.tap` was not tested on WebKit. The `Escape`/`Enter`/WASD keys were not exercised; only Space was.
- Screenshots were viewed downscaled (desktop 1280×800 shown as 1200×750); I converted coordinates ×1.067.

## Evidence index
- Assets and hashes: `opus-evidence/assets/{moonwake.html,moonwake.js,moonwake.css,sha256.txt,html.headers}`
- Harness: `opus-evidence/harness/h.cjs`; command and timing logs: `harness/chromium-mobile.log`, `harness/webkit-desktop.log`, `harness/chromium-landscape.log`
- Captures: `opus-evidence/caps/cm-001…030`, `wd-001…021`, `cl-001`, `cl2-001`, `cl3-001`. All are my own fresh captures from this run.

END a738d7c985b64479ab7cda7ec395535a
