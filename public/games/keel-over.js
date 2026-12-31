// Coordinates in deck space: x right, z toward camera, y up.
const colors = ['#ff876b', '#62e9f0', '#ffda62', '#ceacff'];
const cells = Array.from({ length: 25 }, (_, i) => ({ x: (i % 5) - 2, z: Math.floor(i / 5) - 2 }));
const letter = ({ x, z }) => 'ABCDE'[x + 2] + (z + 3);
const same = (a, b) => a.x === b.x && a.z === b.z;
const inside = (c) => Math.max(Math.abs(c.x), Math.abs(c.z)) <= 2;
const rounds = 6;
const ports = ['Sunset Bay', 'Crosswind', 'Storm Strait', 'Dawn Harbor'];
export const portCount = (seats) => Math.max(2, seats);
// A plain 12-chart loop always gives each chart the same lead (2, 3 and 4
// all divide 12). Offset each pass by one to cover every chart/lead pair.
export const voyageCourse = (voyage) => (voyage + Math.floor(voyage / 12)) % 12;
export const turnPlayer = (seats, lead, leg, turn) =>
  (lead + leg + turn + Math.floor(turn / seats)) % seats;
const value = (c) => (c.kind === 'iron' ? 5 : c.kind === 'bolt' ? 1 : 3);
const mass = (c) => (c.kind === 'iron' ? 2 : 1);
const marked = (c, sea) => sea.stars.some((s) => same(s, c));
const dir = (x, z) => ['↖', '↑', '↗', '←', '•', '→', '↙', '↓', '↘'][4 + Math.sign(x) + 3 * Math.sign(z)];
const pull = (x, z) =>
  [x ? dir(x, 0) + Math.abs(x) : '', z ? dir(0, z) + Math.abs(z) : ''].join(' ').trim() || '0';
export function forecast(leg, round, course = 0) {
  const wind = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];
  const [x, z] = wind[(round + leg + course) % 4];
  const spot = cells[[6, 14, 3, 15, 18, 7, 20, 13, 1, 9, 16, 2][(leg * 3 + round + course) % 12]];
  return { x: x * leg, z: z * leg, stars: [spot, { x: -spot.x, z: -spot.z }] };
}

export function tilt(cargo, cell, player, sea = { x: 0, z: 0 }) {
  if (
    !Number.isInteger(cell.x) ||
    !Number.isInteger(cell.z) ||
    !inside(cell) ||
    cargo.some((c) => same(c, cell))
  )
    return null;
  const before = [...cargo, { ...cell, player }];
  const arm = (axis) =>
    Math.max(
      -2,
      Math.min(
        2,
        cargo.reduce((s, c) => s + mass(c) * c[axis], 0),
      ),
    );
  const base = { x: arm('x'), z: arm('z') };
  const x = base.x + cell.x * mass(cell) + sea.x,
    z = base.z + cell.z * mass(cell) + sea.z;
  const dx = Math.abs(x) >= 3 ? Math.sign(x) : 0,
    dz = Math.abs(z) >= 3 ? Math.sign(z) : 0;
  // A mooring transfers its reaction up the whole line of touching crates.
  const held = new Set(before.filter((c) => c.kind === 'bolt'));
  if (dx || dz)
    for (const c of [...before].sort((a, b) => (b.x - a.x) * dx + (b.z - a.z) * dz)) {
      const next = before.find((n) => n.x === c.x + dx && n.z === c.z + dz);
      if (held.has(next)) held.add(c);
    }
  const moved = before.map((c) => (held.has(c) ? { ...c } : { ...c, x: c.x + dx, z: c.z + dz }));
  return {
    before,
    base,
    x,
    z,
    dx,
    dz,
    moved,
    after: moved.filter(inside),
    lost: moved.filter((c) => !inside(c)),
  };
}

export function captain(cargo, player, sea = { x: 0, z: 0, stars: [] }, stock = {}, round = 0) {
  let best = -Infinity,
    choice;
  for (const kind of ['crate', 'iron', 'bolt']) {
    if (kind !== 'crate' && !stock[kind]) continue;
    for (const pos of cells) {
      const cell = kind === 'crate' ? pos : { ...pos, kind };
      const t = tilt(cargo, cell, player, sea);
      if (!t) continue;
      let score = kind === 'iron' && round < 4 ? -1.6 : 0;
      for (const c of t.after) {
        const risk = c.kind === 'bolt' ? 0 : (5 - round) * 0.021 * (c.x * c.x + c.z * c.z);
        score += (c.player === player ? 1 : -0.84) * (value(c) * (1 - risk) + (marked(c, sea) ? 2 : 0));
      }
      if (score > best) {
        best = score;
        choice = cell;
      }
    }
  }
  return choice;
}

export function payout(board, sea, seats, dock) {
  return Array.from({ length: seats }, (_, p) =>
    board.reduce((s, c) => s + (c.player === p ? (marked(c, sea) ? 2 : 0) + (dock ? value(c) : 0) : 0), 0),
  );
}
export function camera(rx, rz) {
  const a = Math.cos(rx),
    b = Math.sin(rx),
    c = Math.cos(rz),
    d = Math.sin(rz);
  return (x, z, y = 0) => {
    const X = x * a + y * b,
      Y = (y * a - x * b) * c - z * d,
      Z = z * c + (y * a - x * b) * d;
    const scale = 625 / (13 - 0.63 * Y - 0.777 * Z);
    return [180 + scale * X, 145 + scale * (0.777 * Z - 0.63 * Y)];
  };
}
// Hit-test the same projected deck polygons that are drawn, including resting lean.
export function pickTile(u, v, project) {
  for (const cell of cells) {
    const polygon = [[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48]]
      .map(([x,z]) => project(cell.x+x, cell.z+z));
    let inside = false;
    for (let i=0,j=3;i<4;j=i++) {
      const [xi,yi]=polygon[i], [xj,yj]=polygon[j];
      if ((yi>v)!==(yj>v) && u<(xj-xi)*(v-yi)/(yj-yi)+xi) inside=!inside;
    }
    if (inside) return {...cell};
  }
  return null;
}
const restingCamera = () => camera(0.13, 0.08);
function render(ctx, board, project, selected, preview, owner, sea, leg, time = 0, wreckage = []) {
  const poly = (points, fill, stroke) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  };
  const label = (s, [x, y], color, size = 12) => {
    ctx.fillStyle = color;
    ctx.font = '900 ' + size + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
  };
  const circle = (x, y, r, color) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fillStyle = color;
    ctx.fill();
  };
  const gradient = (a, b, top, bottom) => {
    const g = ctx.createLinearGradient(0, a, 0, b);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    return g;
  };
  ctx.fillStyle = gradient(
    0,
    48,
    ['#57397a', '#20468b', '#14223e', '#305e78'][leg],
    ['#ffaf71', '#85ead6', '#a2a1ce', '#f5dba5'][leg],
  );
  ctx.fillRect(0, 0, 360, 50);
  for (const r of [34, 24, 16]) circle(267, 34, r, r > 16 ? '#fff2bd30' : '#fff1b9');
  for (let i = 0; i < 35; i++) circle((i * 113) % 360, (i * i * 13) % 40, 0.7, '#fffddda6');
  poly(
    [
      [0, 48],
      [0, 23],
      [35, 35],
      [57, 25],
      [97, 41],
      [116, 33],
      [149, 46],
      [203, 48],
    ],
    '#49395888',
  );
  poly(
    [
      [0, 48],
      [0, 35],
      [22, 29],
      [44, 33],
      [60, 43],
      [91, 48],
    ],
    '#202845',
  );
  poly(
    [
      [360, 50],
      [360, 23],
      [343, 26],
      [325, 39],
      [303, 44],
      [282, 50],
    ],
    '#213052',
  );
  poly(
    [
      [22, 33],
      [25, 10],
      [31, 10],
      [34, 33],
    ],
    '#fff0c9',
  );
  poly(
    [
      [23, 25],
      [24, 19],
      [32, 16],
      [33, 22],
    ],
    '#df4c42',
  );
  poly(
    [
      [21, 10],
      [28, 4],
      [35, 10],
    ],
    '#172945',
  );
  circle(28, 13, 3, '#ffe057');
  poly(
    [
      [31, 12],
      [131, 4],
      [131, 18],
      [31, 14],
    ],
    '#ffefb134',
  );
  ctx.fillStyle = gradient(48, 310, ['#4697ac', '#168b99', '#415e89', '#64abb5'][leg], '#051931');
  ctx.fillRect(0, 48, 360, 262);
  for (let i = 0; i < 225; i++) {
    const x = (i * 137) % 365,
      y = 49 + ((i * i * 73) % 261);
    ctx.fillStyle = Math.abs(x - 267) < 30 && y < 105 ? '#ffe5ad91' : '#83ffff36';
    ctx.fillRect(x, y, 4 + (i % 17), 1 + (i % 2));
  }
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(180, 174, 151 + i * 6, 112 + i * 5, 0, 0, 7);
    if (!i) {
      ctx.fillStyle = '#031c38ab';
      ctx.fill();
    }
    ctx.strokeStyle = '#99fff84a';
    ctx.stroke();
  }
  function box(x, z, w, h, base, top, edge, stroke) {
    const face = (y) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => project(x + i * w, z + j * w, y));
    const low = face(base),
      high = face(base + h);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      poly([low[i], low[j], high[j], high[i]], edge, '#112737');
    }
    poly(high, top, stroke);
  }
  box(0, 0, 2.57, 0.34, -0.37, '#482737', '#622f34', '#f4bb75');
  for (let x = -2; x <= 2; x++) {
    const [u, v] = project(x, 2.57, -0.17);
    circle(u, v, 5, '#efac5e');
    circle(u, v, 3, '#15253c');
  }
  for (const cell of cells) {
    const { x, z } = cell,
      focus = selected && same(cell, selected),
      star = marked(cell, sea);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => project(x + i * 0.48, z + j * 0.48));
    const grain = gradient(corners[0][1], corners[2][1], (x + z) % 2 ? '#d38c61' : '#efac6c', '#9b543c');
    poly(
      corners,
      focus ? colors[owner] : star ? '#235769' : grain,
      focus ? 'white' : star ? '#ffec71' : '#f7c68c',
    );
    for (let i = -1; i < 2; i++) {
      ctx.beginPath();
      ctx.moveTo(...project(x - 0.45, z + i * 0.23));
      ctx.lineTo(...project(x + 0.45, z + i * 0.23 + 0.03));
      ctx.strokeStyle = '#48273755';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    for (const d of [-1, 1]) circle(...project(x + d * 0.38, z + d * 0.34), 1.3, '#60303a');
    if (star) label('★', project(x, z), '#ffdf66', 24);
    if (!time && z === -2) {
      const [u, v] = project(x, -2.91);
      circle(u, v - 13, 8, '#08243e');
      label('ABCDE'[x + 2], [u, v - 13], '#fff');
    }
    if (!time && x === -2) label(z + 3, project(-2.84, z), '#fff');
  }
  const progress = Math.min(1, Math.max(0, (time - 0.28) / 0.48)) ** 2;
  const list = preview ? preview.before : board;
  list.forEach((item, i) => {
    const dest = preview?.moved[i] || item,
      doomed = !inside(dest);
    const ghost = selected && i === list.length - 1;
    const x = item.x + (dest.x - item.x) * progress,
      z = item.z + (dest.z - item.z) * progress;
    const sink = doomed ? Math.max(0, (time - 0.72) / 0.28) : 0;
    const y = (time && i === list.length - 1 ? Math.max(0, 1 - time * 5) : 0) - sink * sink;
    const [u, v] = project(x, z);
    if (sink)
      for (let j = 0; j < 15; j++)
        circle(
          Math.min(335, Math.max(25, u)) + Math.cos(j * 2.4) * 26 * sink,
          Math.min(293, v) - Math.sin(sink * 2.9) * (12 + j * 2),
          3 - sink * 2,
          '#d3ffff',
        );
    ctx.globalAlpha = ghost ? 0.79 : 1 - sink;
    const h = item.kind === 'iron' ? 0.59 : 0.39;
    box(
      x,
      z,
      0.39,
      h,
      y,
      colors[item.player],
      ['#a83941', '#147293', '#aa6330', '#664e95'][item.player],
      doomed ? '#fc2355' : ghost ? 'white' : '#132535',
    );
    for (const d of [-1, 1]) {
      const stripe = (offset, height) => project(x + d * offset, z + 0.395, y + height);
      poly(
        [stripe(0.2, 0), stripe(0.29, 0), stripe(0.29, h), stripe(0.2, h)],
        item.kind === 'iron' ? '#ffce69' : '#172038aa',
      );
    }
    label(
      'P' + (item.player + 1).toString() + (item.kind === 'bolt' ? '⚓' : item.kind === 'iron' ? '◆' : ''),
      project(x, z, y + h),
      '#112137',
      14,
    );
    if (marked(item, sea) && !time) label('★', project(x - 0.31, z - 0.3, h + 0.05), '#fffb98', 15);
    if (preview && !time && (preview.dx || preview.dz)) {
      const [a, b] = project(x, z + 0.32, h);
      circle(a, b, 9, doomed ? '#b4003b' : '#132535');
      label(doomed ? '×' : same(dest, item) ? '‖' : dir(preview.dx, preview.dz), [a, b], 'white', 15);
    }
    ctx.globalAlpha = 1;
  });
  // Dedicated perimeter lanes: even all 18 retained losses on one edge fit.
  // Draw after the deck so the rolling hull never hides earlier spills.
  const lanes = { left: 0, right: 0, bow: 0, stern: 0 };
  for (const item of wreckage) {
    const edge = item.x < -2 ? 'left' : item.x > 2 ? 'right' : item.z < -2 ? 'bow' : 'stern';
    const slot = lanes[edge]++;
    const side = edge === 'left' || edge === 'right';
    const x = side ? (edge === 'left' ? 10 : 350) : 46 + slot * 17;
    const y = side ? 28 + slot * 15 : (edge === 'bow' ? 9 : 296);
    circle(x, y, 7.5, '#061e33');
    circle(x, y, 6.5, colors[item.player]);
    label(item.player + 1, [x, y], '#061e33', 10);
  }
}

// Keep both gauges and their signed inputs clear of the water and cargo.
function instruments(move, sea) {
  const load = move.before.at(-1);
  const gauge = (force) => Array.from({ length: 7 }, (_, i) => {
    const tick = i - 3;
    const active = tick === 0 || (Math.sign(tick) === Math.sign(force) && Math.abs(tick) <= Math.abs(force));
    return '<i class="' + (!active ? '' : Math.abs(tick) === 3 ? 'limit' : 'lit') + '"></i>';
  }).join('');
  return 'Deck ' + pull(move.base.x, move.base.z) +
    ' + load ' + pull(load.x * mass(load), load.z * mass(load)) + ' + tide ' + pull(sea.x, sea.z) +
    '<div>X' + gauge(move.x) + '<b>SLIDE 3</b>' + gauge(move.z) + 'Z</div>';
}
export function standings(bank, saved, opening = bank) {
  const high = Math.max(...bank);
  const tied = bank.flatMap((n, p) => (n === high ? [p] : []));
  const delivered = tied.filter((p) => saved[p] === Math.max(...tied.map((i) => saved[i])));
  // Equal totals: starting the last leg lower means scoring more in the storm.
  const lowest = Math.min(...delivered.map((p) => opening[p]));
  return delivered.filter((p) => opening[p] === lowest);
}

export function mountKeel({ mount, vibrate, beep }) {
  mount.innerHTML = `<section class="keel" aria-label="Keel Over">
  <style>
  .keel{max-width:480px;margin:auto;display:grid;gap:6px;color:#e0ffff;font:600 14px/1.35 system-ui;background:linear-gradient(#16354c,#071b31);padding:9px;border-radius:20px;border:1px solid #46748c}
  .keel canvas{display:block;width:min(100%,51svh);justify-self:center;border-radius:14px;touch-action:manipulation}
  .keel button{background:#16354c;color:#f5ffff;border:1px solid #518191;border-radius:12px;min-height:44px;font:700 14px system-ui;touch-action:manipulation;padding:3px}
  .keel button:disabled{opacity:.58}
  .keel button:not(:disabled):active{transform:scale(.97)}
  .keel #koPlay,.keel button[aria-pressed=true]{background:#ffcf74;color:#182336}
  .keel nav,.keel header,.keel .hold{display:flex;gap:4px;justify-content:center}
  .keel nav button,.keel header b,.keel .hold button{flex:1}
  .keel header b{padding:3px 0;text-align:center;border-radius:10px}
  .keel small{display:block;font-size:11px}
  .keel .meters{min-height:2.7em;text-align:center;font-size:12px;color:#fff4ce}
  .keel .meters div{display:flex;align-items:center;gap:3px;justify-content:center}
  .keel .meters b{margin:0 4px;white-space:nowrap}
  .keel .meters i{flex:0 1 13px;min-width:0;height:8px;border-radius:2px;background:#406580}
  .keel .meters .lit{background:#ffdc8c}
  .keel .meters .limit{background:#ff665f}
  .keel output{min-height:2.7em;font-weight:700}
  .keel .route{color:#ffdf99;text-align:center;font-size:13px}
  .keel summary{cursor:pointer;color:#a6deeb}
  .keel [hidden]{display:none}
  @media(max-height:680px){.keel{gap:3px;padding:4px;font-size:13px}.keel canvas{width:min(100%,39svh)}}
  </style>
  <header></header><div class="route"></div>
  <canvas width="720" height="620" tabindex="0" aria-label="Raft: use arrow keys or bracket keys to select and Enter to load"></canvas>
  <div class="meters" hidden></div>
  <output role="status"></output>
  <nav><button>Solo</button><button>2 crew</button><button>3 crew</button><button>4 crew</button></nav>
  <div class="hold" hidden><button>Crate · 3</button><button>Iron · 5</button><button>Bolt · 1</button></div>
  <button id="koPlay" hidden>Load crate</button>
  <button id="koMenu" hidden>Change crew</button>
  <details><summary>How to play · ★ +2 each round</summary>
  Tap an empty tile, compare cargo, then Load. Pull = old cargo (capped at ±2 per axis) + distance from C3 × weight + tide. At ±3 everything slides one tile on that axis, even diagonally. × sinks. ‖ stays put. Each numbered edge chip marks a spill by that player (most recent 18 this port).
  <p>Iron doubles pull. A bolt never slides and stops the line behind it. Each leg gives you two irons and one bolt.</p>
  Hold a ★ after everyone plays to bank 2 points. The opening player rotates each round, so you may play twice in a row. Stars and tide shift each round. After round 6, bank surviving cargo too, then clear the deck. Play one port per crew member (2 solo): everyone closes one dock. Most points wins; break ties by deliveries, then final-port points, then share the win.</details>
  </section>`;
  const $ = (sel) => mount.querySelector(sel);
  const canvas = $('canvas'),
    ctx = canvas.getContext('2d'),
    play = $('#koPlay'),
    menu = $('#koMenu'),
    info = $('output');
  ctx.scale(2, 2);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let cargo = [],
    wreckage = [],
    seats = 2,
    solo = false,
    lead = 0,
    turn = 0,
    leg = 0,
    voyage = 0,
    course = 0,
    phase = 'lobby',
    choice,
    preview,
    animation,
    timer;
  let bank, saved, stock, kind, last, opening, sea;
  const player = () => turnPlayer(seats, lead, leg, turn);
  const name = (p) => (solo ? (p ? 'Skipper' : 'You') : 'P' + (p + 1));
  const kinds = ['crate', 'iron', 'bolt'];
  const buttons = [...mount.querySelectorAll('.hold button')];
  const round = () => Math.floor(turn / seats);
  function show() {
    const p = player(),
      done = phase === 'end' || phase === 'dock';
    const aboard = payout(cargo, { stars: [] }, seats, true);
    $('header').innerHTML = bank
      .map(
        (n, i) =>
          '<b style="color:' +
          colors[i] +
          ';background:#102639;border:2px solid ' +
          (!done && p === i ? colors[i] : 'transparent') +
          '">' +
          name(i) +
          ' · ' +
          n +
          '<small>' +
          (done ? saved[i] + ' saved' : aboard[i] + ' at risk · ' + saved[i] + ' delivered') +
          '</small></b>',
      )
      .join('');
    $('.route').textContent =
      leg +
      1 +
      '/' + portCount(seats) + ' ' +
      (done
        ? ports[leg] + ' · Docked'
        : '· R' +
          (round() + 1) +
          '/6 · Tide ' +
          pull(sea.x, sea.z) +
          (round() < 5 ? ' · Next ' + nextTide() : ''));
    render(ctx, cargo, restingCamera(), choice, preview, p, sea, leg, 0, wreckage);
    const meters = $('.meters');
    meters.hidden = done;
    meters.innerHTML = preview ? instruments(preview, sea) :
      'Deck tips at 3 pull on either axis.<br>Numbered edge chips show spilled cargo.';
    $('.hold').hidden = done;
    if (done) {
      const winners = standings(bank, saved, opening);
      const reason = standings(bank, saved).length > 1 ? ' · final-port points' : ' · more deliveries';
      const tied = bank.filter((n) => n === Math.max(...bank)).length > 1;
      info.textContent =
        phase === 'end'
          ? (winners.length > 1 ? 'Shared win: ' : 'Winner: ') +
            winners.map(name).join(' + ') +
            ' · ' +
            bank.join(' : ') +
            (tied && winners.length === 1 ? reason : '')
          : ports[leg] + ' delivered · ' + bank.map((n, i) => name(i) + ' +' + (n - opening[i])).join(' / ');
      play.textContent =
        phase === 'end' ? 'Rematch · ' + name((lead + 1) % seats) + ' first' : 'Sail to ' + ports[leg + 1];
      play.disabled = false;
      menu.hidden = phase !== 'end';
      return;
    }
    buttons.forEach((b, i) => {
      const k = kinds[i];
      b.disabled = phase !== 'pick' || stock[p][k] === 0;
      b.setAttribute('aria-pressed', String(k === kind));
      b.innerHTML = [
        'Crate · 3<small>Normal</small>',
        '◆ Iron · 5<small>2× pull · ' + stock[p].iron + ' left</small>',
        '⚓ Bolt · 1<small>Fixed · ' + stock[p].bolt + ' left</small>',
      ][i];
    });
    play.disabled = phase !== 'pick' || !choice;
    if (!choice) {
      info.textContent =
        name(p) +
        (phase === 'bot' ? ' is thinking…' : ' — tap an empty square') +
        ' · ' +
        (last || 'Hold ★ for +2');
      play.textContent = 'Choose a square';
      return;
    }
    const { x, z, dx, dz, lost, after } = preview;
    const bonus = after.filter((c) => marked(c, sea)).map((c) => name(c.player));
    info.textContent =
      name(p) +
      ' · ' +
      letter(choice) +
      ' · Pull ' +
      pull(x, z) +
      ' · ' +
      (dx || dz ? 'Slide ' + dir(dx, dz) : 'Balanced') +
      ' · ' +
      (lost.length ? '× ' + lost.map((c) => name(c.player) + ': ' + value(c) + ' cargo lost').join(', ') : 'Safe') +
      (bonus.length ? ' · Provisional ★ ' + bonus.join(', ') : '');
    play.textContent = 'Load ' + kind + ' at ' + letter(choice);
  }
  function nextTide() {
    const next = forecast(leg, round() + 1, course);
    return pull(next.x, next.z) + ' ★' + next.stars.map(letter).join('/');
  }
  function begin() {
    choice = preview = null;
    kind = 'crate';
    phase = turn === seats * rounds ? (leg === portCount(seats) - 1 ? 'end' : 'dock') : solo && player() === 1 ? 'bot' : 'pick';
    if (turn < seats * rounds) sea = forecast(leg, round(), course);
    show();
    if (phase === 'bot')
      timer = setTimeout(() => {
        const cell = captain(cargo, 1, sea, stock[1], round());
        kind = cell.kind || 'crate';
        choose(cell);
        timer = setTimeout(commit, 700);
      }, 400);
  }
  function choose({ x, z }) {
    const cell = { x, z, kind };
    const result = tilt(cargo, cell, player(), sea);
    if (!result) {
      choice = preview = null;
      show();
      return;
    }
    preview = result;
    choice = cell;
    show();
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        kind = kinds[i];
        if (choice) choose(choice);
        else show();
      }),
  );
  function commit() {
    if (!preview || !['pick', 'bot'].includes(phase)) return;
    phase = 'slide';
    play.disabled = true;
    buttons.forEach((b) => (b.disabled = true));
    vibrate('light');
    beep(360);
    const start = performance.now(),
      move = preview;
    function frame(now) {
      const t = reduced.matches ? 1 : Math.min(1, Math.max(0.001, (now - start) / 980));
      const lean = Math.sin(Math.PI * t) * 0.045;
      render(
        ctx,
        cargo,
        camera(0.13 + Math.max(-5, Math.min(5, move.x)) * lean, 0.08 + Math.max(-5, Math.min(5, move.z)) * lean),
        null,
        move,
        player(),
        sea,
        leg,
        t,
        wreckage,
      );
      if (t < 1) {
        animation = requestAnimationFrame(frame);
        return;
      }
      wreckage = [...wreckage, ...move.lost].slice(-18);
      last = move.lost.length ? 'Spill: ' + move.lost.map((c) => name(c.player) + ' −' + value(c) + ' cargo').join(', ') + ' · spill costs no banked points' : '';
      if (kind !== 'crate') stock[player()][kind]--;
      cargo = move.after;
      const previousPlayer = player();
      turn++;
      if (turn < seats * rounds && player() === previousPlayer)
        last = name(player()) + ' again — consecutive turn' + (last ? ' · ' + last : '');
      if (move.lost.length) {
        beep(130, 0.2);
        vibrate('heavy');
      }
      if (turn % seats === 0) {
        const dock = turn === rounds * seats;
        const earned = payout(cargo, sea, seats, dock);
        bank = bank.map((n, i) => n + earned[i]);
        if (dock) for (const c of cargo) saved[c.player]++;
        if (earned.some(Boolean))
          last += ' ★ ' + earned.flatMap((n, i) => (n ? [name(i) + ' +' + n] : [])).join(' / ');
      }
      begin();
    }
    animation = requestAnimationFrame(frame);
  }
  function sail() {
    opening = [...bank];
    stock = bank.map(() => ({ iron: 2, bolt: 1 }));
    turn = 0;
    cargo = [];
    wreckage = [];
    last = '';
    begin();
  }
  function start(n, first) {
    solo = n === 1;
    seats = Math.max(2, n);
    lead = first;
    leg = 0;
    bank = Array(seats).fill(0);
    saved = [...bank];
    $('nav').hidden = menu.hidden = true;
    play.hidden = false;
    sail();
  }
  function lobby() {
    phase = 'lobby';
    play.hidden = menu.hidden = $('.hold').hidden = $('.meters').hidden = true;
    $('nav').hidden = false;
    $('header').textContent = '2–4 PORTS   /   ONE DOCK CLOSE EACH';
    $('.route').textContent = '6 rounds per port · one port per crew member (2 solo)';
    info.textContent =
      'Spill their cargo. Hold ★ for +2 each round. Deliver your crates every six rounds to bank their value.';
    render(
      ctx,
      [
        { x: -2, z: 1, player: 0 },
        { x: -1, z: 0, player: 1, kind: 'iron' },
        { x: 1, z: -1, player: 2 },
        { x: 2, z: 0, player: 3 },
      ],
      camera(0.13, 0.08),
      null,
      null,
      0,
      forecast(0, 0),
      0,
    );
  }
  mount.querySelectorAll('nav button').forEach((b, i) => (b.onclick = () => start(i + 1, 0)));
  menu.onclick = lobby;
  play.onclick = () => {
    if (phase === 'end') {
      course = voyageCourse(++voyage);
      start(solo ? 1 : seats, (lead + 1) % seats);
    } else if (phase === 'dock') {
      leg++;
      sail();
    } else if (phase === 'pick') commit();
  };
  canvas.onclick = (e) => {
    if (phase !== 'pick') return;
    const r = canvas.getBoundingClientRect(),
      u = ((e.clientX - r.left) * 360) / r.width,
      v = ((e.clientY - r.top) * 310) / r.height;
    const cell = pickTile(u, v, restingCamera());
    if (cell) choose(cell);
    else { choice = preview = null; show(); }
  };
  canvas.onkeydown = (e) => {
    if (phase !== 'pick') return;
    if (e.key === 'Enter' && !e.repeat) {
      commit();
      return;
    }
    if (e.key === '[' || e.key === ']') {
      e.preventDefault();
      const free = cells.filter(cell => !cargo.some(c => same(c, cell)));
      const at = free.findIndex(cell => choice && same(cell, choice));
      if (free.length) {
        const next = at < 0 ? (e.key === ']' ? 0 : free.length - 1) : (at + (e.key === ']' ? 1 : -1) + free.length) % free.length;
        choose(free[next]);
      }
      return;
    }
    const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!dir) return;
    e.preventDefault();
    const i = choice ? cells.findIndex((c) => same(c, choice)) : 12;
    if (choice) {
      for (let k = 1; k < 5; k++) {
        const cell = { x: ((choice.x + 7 + k * dir[0]) % 5) - 2, z: ((choice.z + 7 + k * dir[1]) % 5) - 2 };
        if (!cargo.some((c) => same(c, cell))) {
          choose(cell);
          return;
        }
      }
    }
    const step = dir[0] || dir[1] * 6;
    for (let k = choice ? 1 : 0; k <= 25; k++) {
      const cell = cells[(i + k * step + 125) % 25];
      if (!cargo.some((c) => same(c, cell))) {
        choose(cell);
        return;
      }
    }
  };
  lobby();
  return () => {
    cancelAnimationFrame(animation);
    clearTimeout(timer);
  };
}
