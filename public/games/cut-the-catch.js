// Every market is public, including future orders. Digits are token face values.
export const markets = [
  ["112234", "133244", "222314", "414113", "332421", "442123"],
  ["144322", "231331", "421134", "332244", "121332", "443112"],
  ["342311", "443211", "123221", "214434", "133214", "322443"],
].map((rows) => rows.map((row) => Array.from(row, Number)));
export const orders = [
  [1, 2, 3],
  [2, 3, 4],
  [1, 3, 4],
  [1, 2, 4],
  [1, 2, 3],
  [2, 3, 4],
];
export function start(market = 0, mirror = false) {
  return {
    market,
    mirror,
    round: 0,
    players: [
      { score: 0, hold: [] },
      { score: 0, hold: [] },
    ],
    log: [],
  };
}
export const splitter = (s) => (s.round + Number(s.mirror)) % 2;
export function lots(s, mask) {
  if (!Number.isInteger(mask) || mask < 1 || mask > 62 || s.round >= 6)
    throw RangeError("Two live lots required");
  const tray = markets[s.market][s.round];
  return [true, false].map((side) =>
    tray.filter((_, i) => Boolean(mask & (1 << i)) === side),
  );
}
export function bank(player, catchLot, order) {
  const hold = [...player.hold, ...catchLot].sort();
  let gain = 0,
    contracts = 0,
    pairs = 0;
  while (order.every((v) => hold.includes(v))) {
    for (const v of order) hold.splice(hold.indexOf(v), 1);
    gain += 15;
    contracts++;
  }
  for (let i = hold.length - 1; i > 0; i--) {
    if (hold[i] === hold[i - 1]) {
      gain += 2 * hold[i];
      pairs++;
      hold.splice(i - 1, 2);
      i--;
    }
  }
  return { hold, score: player.score + gain, gain, contracts, pairs };
}
// Mask always denotes the human's eventual lot in a settlement.
export function settle(s, mask) {
  const cargo = lots(s, mask);
  const players = s.players.map((p, i) => bank(p, cargo[i], orders[s.round]));
  return {
    ...s,
    round: s.round + 1,
    players,
    log: [...s.log, { players, cargo }],
  };
}
const sum = (xs) => xs.reduce((n, x) => n + x, 0);
// Per-decision memoization: scores are additive, so only round and residual
// holds affect future gains. Banking leaves at most one of each of four species:
// at most 6 * 16 * 16 states, each with 62 legal allocations. No persistent
// cache: public market/order edits cannot leave stale policy values behind.
function evaluator(s, policy) {
  const memo = new Map();
  // Harbor Pike plans the current tray, banking only real gains.
  // The exact aware policy remains available for analysis, not the live opponent.
  const horizon = policy === "harbor" ? Math.min(6, s.round + 1) : 6;
  function continuation(state) {
    if (state.round === horizon) return 0;
    const key = `${state.round}:${state.players.map(p => p.hold.join("")).join(":")}`;
    if (memo.has(key)) return memo.get(key);
    let best = splitter(state) ? Infinity : -Infinity;
    for (let m = 1; m <= 31; m++) {
      const a = allocation(state, m), b = allocation(state, 63 - m);
      // Human splitter maximizes the CPU chooser's minimum; CPU splitter
      // minimizes the human chooser's maximum. Values always use human sign.
      best = splitter(state)
        ? Math.min(best, Math.max(a, b))
        : Math.max(best, Math.min(a, b));
    }
    memo.set(key, best);
    return best;
  }
  function allocation(state, mask) {
    const after = settle(state, mask);
    return after.players[0].gain - after.players[1].gain + continuation(after);
  }
  return mask => policy === "face"
    ? sum(lots(s, mask)[0]) - sum(lots(s, mask)[1])
    : allocation(s, mask);
}
// Market opening: offer two lots as close in face value as possible before
// either hold exists. Pike chooses by banked gain from the first tray onward.
// play() binds the opponent for subsequent trays; a detached midgame position
// from settle() alone is analysis, so solve it exactly. Explicit policies
// ("aware", "face", "harbor") always bypass the market opening convention.
const opponent = s => s.policy ?? (s.round === 0 ? "harbor" : "aware");

// Splitter maximizes the worse of two outcomes. Chooser takes the better.
export function cut(s, policy = s.round === 0 ? "face" : opponent(s)) {
  const value = evaluator(s, policy);
  let best = -Infinity,
    mask;
  for (let m = 1; m <= 31; m++) {
    const a = value(m), b = value(63 - m);
    const floor = splitter(s) ? -Math.max(a, b) : Math.min(a, b);
    // With equally good guarantees, Harbor prefers evenly sized lots.
    const even = policy === "harbor" && floor === best &&
      Math.abs(lots(s, m)[0].length - 3) < Math.abs(lots(s, mask)[0].length - 3);
    if (floor > best || even) {
      best = floor;
      mask = m;
    }
  }
  return mask;
}
export function pick(s, mask, policy = opponent(s)) {
  const value = evaluator(s, policy);
  const a = value(mask), b = value(63 - mask);
  return splitter(s) ? (a >= b ? mask : 63 - mask) : (a <= b ? mask : 63 - mask);
}
export function play(s, mask, policy = opponent(s)) {
  return { ...settle(s, splitter(s) ? mask : pick(s, mask, policy)), policy };
}

export function result(s) {
  const diff = s.players[0].score - s.players[1].score;
  return diff > 0 ? "You win" : diff < 0 ? "Pike wins" : "Shared win";
}

const names = ["", "Clam", "Fish", "Crab", "Squid"];
const icons = [
  "",
  '<path d="M10 29C-7 10 9 5 12 7Q16 1 20 7C26 4 39 12 22 29Z"/><path d="M16 25V9M12 25L7 13M20 25L25 13" stroke="currentColor" stroke-width="2"/>',
  '<path d="M3 8L10 13Q21 1 31 16Q21 31 10 19L3 24Z"/><circle cx="23" cy="14" r="2" fill="currentColor"/>',
  '<ellipse cx="16" cy="18" rx="10" ry="7"/><path d="M9 18Q3 16 3 8L6 11L9 7M23 18Q29 16 29 8L26 11L23 7M11 20L4 26M21 20L28 26M13 12V9M19 12V9" stroke="inherit" stroke-width="3" stroke-linecap="round"/>',
  '<path d="M6 18Q6 7 16 2Q26 7 26 18Q16 24 6 18"/><path d="M9 17Q10 25 5 26M15 18L13 29M19 18L21 29M23 17Q22 25 27 26" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="14" r="2" fill="currentColor"/><circle cx="20" cy="14" r="2" fill="currentColor"/>',
];
const token = (v) =>
  `<span class="ct${v}" title="${names[v]} · ${v}" aria-label="${names[v]} ${v}" role="img"><svg viewBox="0 0 32 32" aria-hidden="true">${icons[v]}</svg>${v}</span>`;
const strip = (xs) => xs.map(token).join("");
const style = `
.catchGame{--a:#ffcb66;--b:#78eddf;color:#fff9e4;background:radial-gradient(ellipse at 80% 0,#1d5360,transparent 52%),#102838;border:1px solid #42727a;padding:clamp(7px,2vw,18px);border-radius:22px;margin:auto;max-width:650px;font:15px/1.3 system-ui;text-align:left;container-type:inline-size}
.catchGame *{box-sizing:border-box}
.catchGame .row,.catchGame header,.catchGame aside{display:flex;align-items:center;justify-content:space-between;gap:4px}
.catchGame header,.catchGame small{font:700 12px/1.5 ui-monospace,monospace;letter-spacing:.04em;color:#bce4e3}
.catchGame .duo,.catchGame .tray{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:9px 0}
.catchGame article,.catchGame .quote{background:#061a26aa;padding:8px;border:1px solid #365561;border-radius:12px}
.catchGame article strong{font-size:24px;color:var(--b)}
.catchGame article+article strong{color:#ffac84}
.catchGame .order{background:#ffe5ac;color:#392b23;padding:8px;border-radius:5px;border-block:2px dashed #a67a45;font-weight:800}
.catchGame span[role=img]{display:inline-flex;align-items:center;color:#102333;background:var(--paper);padding:2px;border-radius:6px;font:bold 13px system-ui;vertical-align:middle;margin:1px}
.catchGame svg{fill:#152d3d;stroke:#152d3d;color:var(--paper);width:19px;height:19px}
.catchGame .ct1{--paper:#ffe3a9}.catchGame .ct2{--paper:#8fe3f9}.catchGame .ct3{--paper:#ff957e}.catchGame .ct4{--paper:#ddbdff}
.catchGame h2{font:900 clamp(23px,6cqw,32px)/1.15 Georgia,serif;color:#fff4d9;margin:12px 0 4px;letter-spacing:-.02em}
.catchGame p{font:14px/1.4 system-ui;margin:4px 0;color:#d5e6ec}
.catchGame button,.catchGame .fixed{background:#173c48;border:1px solid #638995;box-shadow:0 3px #081623;color:white;cursor:pointer;min-width:0;min-height:45px;padding:6px 2px;font:800 15px system-ui;touch-action:manipulation;border-radius:11px;width:100%;margin:0;text-align:center}
.catchGame button:focus-visible,.catchGame summary:focus-visible{outline:3px solid white;outline-offset:2px}
.catchGame button:enabled:hover{filter:brightness(1.15)}
.catchGame button:active{transform:translateY(2px)}
.catchGame .tray{grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.catchGame .tray span[role=img]{display:flex;justify-content:center;flex-direction:column;margin:0 auto 4px;font-size:16px}
.catchGame .tray svg{width:clamp(27px,9cqw,45px);height:auto}
.catchGame .tray>*{background:#153e4b;border-color:var(--b);color:var(--b)}
.catchGame .tray .A{background:#493828;border-color:var(--a);color:var(--a)}
.catchGame .fixed{cursor:default}
.catchGame .quote{font:700 13px/1.6 system-ui;text-align:center}
.catchGame .quote:first-child,.catchGame .take:first-child{color:var(--a);border-color:var(--a)}
.catchGame .quote:last-child,.catchGame .take:last-child{color:var(--b);border-color:var(--b)}
.catchGame .take{line-height:1.6;font-size:14px}
.catchGame .primary{background:var(--a);color:#142834;border-color:#ffeba8}
.catchGame button:disabled{opacity:.5;cursor:default}
.catchGame aside{flex-wrap:wrap;margin:12px 0 6px;border-top:1px solid #42727a;padding-top:8px}
.catchGame summary{cursor:pointer;color:#a5e7e3;padding:10px 0;font-weight:bold}
.catchGame .receipt{border-top:1px dashed #62838b;padding:5px 0;font-size:13px}
.catchGame .allocationSummary{border:1px solid #657d87;border-left:3px solid #ffe09c;border-radius:8px;padding:8px;margin:8px 0 12px;background:#132a34}.catchGame .allocationSummary>b{display:block;font-size:13px;margin-bottom:4px}.catchGame .allocationReceipt{font-size:13px;line-height:1.5}
.catchGame .last{color:#ffe09c;min-height:20px;font-size:13px}
@container(max-width:350px){.catchGame svg{width:15px}.catchGame article{padding:5px}.catchGame .quote,.catchGame .take{font-size:12px;padding:5px 1px}.catchGame .order{font-size:13px}.catchGame .tray{gap:2px}}
`;

export function mountCatch({ mount }) {
  let s = start(),
    mask;
  mount.innerHTML = `<section class="catchGame"><style>${style}</style><div class="ctBoard"></div></section>`;
  const root = mount.querySelector(".ctBoard");
  function render(focus) {
    const { players, round: r, market, mirror, log } = s;
    const done = r === 6,
      choosing = splitter(s),
      trays = markets[market];
    const last = log.at(-1);
    const receipt = ({ cargo, players }, i) =>
      `<div class="receipt"><small>TRAY ${i + 1} · ORDER ${strip(orders[i])}</small>${players.map((p, j) => `<div>${j ? "Pike" : "You"} ${strip(cargo[j])} → +${p.gain} (orders: ${p.contracts} · pairs: ${p.pairs})</div>`).join("")}</div>`;
    const valid = mask !== 0 && mask !== 63;
    const title = done
      ? result(s)
      : choosing
        ? "Pick your lot"
        : "Cut the catch";
    const cards = players
      .map(
        (p, j) =>
          `<article><div class="row"><b>${j ? "Pike · CPU" : "You"}</b><strong>${p.score}</strong></div>${p.hold.length ? strip(p.hold) : "<small>Empty hold</small>"}</article>`,
      )
      .join("");
    const preview = (i) => {
      const side = i ? "B" : "A";
      const [you, pike] = valid ? settle(s, i ? 63 - mask : mask).players : [];
      const text = valid
        ? `You +${you.gain} · Pike +${pike.gain}`
        : "Need two lots";
      return choosing
        ? `<button class="take" data-act="${side}">Take ${side}<br>${text}</button>`
        : `<div class="quote">If you get ${side}<br>${text}</div>`;
    };
    root.innerHTML = `<header>PIER 0${market + 1} · ${mirror ? "MIRROR" : "DAY SHIFT"}<b>${done ? "CLOSED" : "TRAY " + (r + 1) + " / 6"}</b></header>
 <div class="duo">${cards}</div>
 <div class="last" role="status">${last ? `Last tray · You +${players[0].gain} · Pike +${players[1].gain} ${players.some((p) => p.contracts) ? "· Order filled!" : ""}` : "Outscore Pike in six trays. Ties share the win."}</div>
 ${last && !done ? `<section class="allocationSummary" aria-label="Completed tray allocation"><b>Completed tray · Cargo received</b>${receipt(last, r - 1).replace('class="receipt"', 'class="allocationReceipt"')}</section>` : ""}
 ${done ? "" : `<div class="row order">Order <div>${strip(orders[r])}</div> +15</div>`}
 <h2 tabindex="-1">${title}</h2>
 ${
   done
     ? `<p>${players[0].score} to ${players[1].score} · Leftovers expire. Swap who cuts first on these same six trays.</p>
 <button class="primary" data-act="mirror">Mirror rematch</button><div class="duo"><button data-act="retry">Replay</button><button data-act="next">Next pier →</button></div>${log.map(receipt).join("")}`
     : `<p>${choosing ? (r === 0 ? "Pike balances the opening by face value. Take a lot; Pike keeps the other." : "Pike split the tray. Take one lot; Pike keeps the other.") : "Tap to move tokens from B to A or back. Pike picks first. You keep the rest."}</p>
 <div class="tray">${trays[r]
   .map((v, i) => {
     const a = !!(mask & (1 << i)),
       side = a ? "A" : "B";
     const content = token(v) + side;
     return choosing
       ? `<div class="fixed ${side}">${content}</div>`
       : `<button class="${side}" data-act="${i}" aria-label="${names[v]} ${v}, lot ${side}, move to ${a ? "B" : "A"}">${content}</button>`;
   })
   .join("")}</div>
 <div class="duo">${preview(0) + preview(1)}</div>
 ${choosing ? "" : `<button class="primary" data-act="seal" ${valid ? "" : "disabled"}>Seal lots · Pike chooses</button>`}
 <p>Orders pay first and use all three. Then pairs pay both values. Singles carry until closing.</p>
 <aside>${r === 5 ? "<small>FINAL TRAY · No points for singles</small>" : `<small>NEXT</small><div>${strip(trays[r + 1])}</div><div>Order ${strip(orders[r + 1])}</div>`}</aside>
 <details><summary>Rules & market ledger</summary><p>Highest score wins. Take turns splitting six tokens into two nonempty lots. Each captain adds their lot to their hold. The pictured trio pays 15 as often as possible. Matching pairs then sell automatically (two crabs pay 6). No token pays twice. Pike opens with equal face value where possible. Otherwise he plans the current tray and favors evenly sized lots when cuts tie. Use the future ledger to plan ahead of him.</p>
 ${log.map(receipt).join("")}${trays
   .slice(r)
   .map(
     (t, i) =>
       `<div class="receipt">#${r + i + 1} ${strip(t)}<br>Order ${strip(orders[r + i])}</div>`,
   )
   .join("")}</details>`
 }
 `;
    if (focus) root.querySelector(focus)?.focus({ preventScroll: true });
  }
  function deal() {
    mask = s.round === 6 ? 0 : splitter(s) ? cut(s) : 0;
    render("h2");
    if (s.round === 6 || s.round === 0) root.scrollIntoView({ block: "start" });
  }
  root.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn || btn.disabled) return;
    const action = btn.dataset.act;
    if (/^\d$/.test(action)) {
      mask ^= 1 << Number(action);
      render(`[data-act="${action}"]`);
      return;
    }
    if (s.round === 6)
      s = start(
        action === "next" ? (s.market + 1) % markets.length : s.market,
        action === "mirror" ? !s.mirror : action === "retry" && s.mirror,
      );
    else s = play(s, action === "B" ? 63 - mask : mask);
    deal();
  };
  mask = 0;
  render();
  return () => {
    root.onclick = null;
    root.parentElement?.remove();
  };
}
