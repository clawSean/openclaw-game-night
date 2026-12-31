export const ui = `<section class="riptide"><style>
body:has(.riptide){background:#07243a}
.shell:has(.riptide){width:100%;max-width:none;margin:0;padding:0;--safe:max(env(safe-area-inset-top),var(--tg-content-safe-area-inset-top,0px))}
.shell:has(.riptide) .appbar{position:absolute;inset:0 0 auto;z-index:2;padding:calc(6px + var(--safe)) 12px 6px;margin:0;border:0;background:#092b40;height:calc(56px + var(--safe))}
.shell:has(.riptide) .appbar h1{font:italic 1000 22px/1 system-ui;color:#fff3cf;text-align:center;text-transform:uppercase;letter-spacing:-1px}
.shell:has(.riptide) .eyebrow{display:none}
.shell:has(.riptide) .nav-button{border:none;background:none;box-shadow:none;color:#fff3cf}
.riptide{margin:0 auto;padding-top:calc(56px + var(--safe));height:100svh;min-height:400px;display:flex;flex-direction:column;color:#fff6d9;font:bold 14px/1.25 system-ui;text-align:center;background:#092b40}
.riptide header,.riptide nav{width:min(100%,680px);margin:0 auto;display:flex;align-items:center;gap:6px;justify-content:space-between;padding:7px 12px}
.riptide .landing,.riptide .flag{position:absolute;transform:translate(-50%,-50%);pointer-events:none;font:900 10px system-ui;letter-spacing:.6px;background:#082237e8;border:1px solid #fff7d990;padding:3px 5px;border-radius:4px}
.riptide .flag{font-size:14px;white-space:nowrap}
.riptide header{background:linear-gradient(110deg,#123e50 0 36%,#0c3046 36% 66%,#123e50 66%);width:100%;padding-inline:max(12px,(100% - 640px)/2);font-size:14px;letter-spacing:.2px}
.riptide strong{color:#ffdb61}
.riptide .lagoon{position:relative;min-height:0;flex:1}
.riptide canvas{width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
.riptide nav button{min-height:48px;flex:1;border:0;background:#1a4860;color:#f9f7dc;font:italic 900 15px/1 system-ui;box-shadow:inset 0 -4px #0003;border-radius:5px;touch-action:manipulation;transform:skew(-5deg);padding:6px 0}
.riptide nav button small{display:block;margin-top:4px;font:700 11px/1 system-ui}
.riptide nav button[aria-pressed=true]{background:#6af4d0;color:#05253a}
.riptide nav button[data-start]{background:#ffce46;color:#202037;flex:1.4;text-transform:uppercase}
.riptide button:disabled{opacity:.6}
.riptide output{display:block;min-height:2.6em;padding:0 10px}
.riptide details{font-size:13px;color:#c8eceb;padding-bottom:env(safe-area-inset-bottom)}
.riptide summary{cursor:pointer;padding:5px}
.riptide details div{max-width:500px;margin:auto;padding:10px;line-height:1.6}
.riptide button[data-vault][aria-pressed=true]{background:#eea1ff}.riptide button[data-bank][aria-pressed=true]{background:#ffa56e}
.riptide .end{position:absolute;inset:0;display:grid;place-content:center;background:#082337aa;color:#fff3ce;font:italic 1000 clamp(22px,6vw,50px)/1.1 system-ui;text-shadow:0 3px #09273e}
.riptide .end:empty{display:none}
.riptide .end em{color:#ffda63;font-size:145%}
.riptide .end small{font:800 15px/2 system-ui}
@media(max-width:370px){.riptide,.riptide header{font-size:12px}.riptide nav button{font-size:13px}}
</style>
<header><span></span><strong></strong><b></b></header>
<div class="lagoon"><canvas aria-label="Tap water to set landing. Arrow keys adjust aim, V switches vault, B banks, Space fires." tabindex="0"></canvas><span class="landing" hidden></span><span class="flag" hidden></span><div class="end"></div></div>
<nav><button data-skim>Skim<small>7.3 m max</small></button><button data-vault>Vault<small>5.6 m max</small></button><button data-bank>Bank<small>9 m max</small></button><button data-start>Launch</button></nav>
<output aria-live="polite"></output>
<details><summary>Field guide · <span></span></summary>
<div>Ten shots across three bays. Tap or drag to aim; the white ring shows your landing. Skim through gold (+100) to open the dock. Land inside its ring (+300). Vault over reefs to snag violet sky pearls (+150). Bank must bounce off one red reef, never two. The mint current pushes surface shots right; vault to clear it. A red trail costs a shot and returns you to your last lie. Finish all three (+300) with shots left (+30 each).<br>Arrows aim · V vault · B bank · Space launch</div></details></section>`;
