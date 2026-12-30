const ID = 'tidal-salvage';
export const WIDTH = 320, HEIGHT = 360, END = 315, STEP = 1 / 120;
const R = 8;
export const CONTRACT = [2, 0, 4, 1, 3];
export const PEGS = [
  [67, 83, 11], [139, 90, 13], [220, 84, 11], [275, 102, 10],
  [35, 147, 10], [104, 149, 13], [181, 147, 12], [251, 160, 13],
  [65, 215, 13], [145, 216, 11], [213, 220, 14], [284, 225, 11],
  [105, 268, 9], [248, 271, 9],
];
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
export function createCapsule(x) {
  return { x: clamp(x, 14, WIDTH - 14), y: 27, vx: 0, vy: 18, time: 0, hits: new Set() };
}
export function stepCapsule(ball, steer) {
  ball.time += STEP;
  ball.vx = clamp((ball.vx + steer * 390 * STEP) * .993, -220, 220);
  ball.vy = Math.min(220, ball.vy + 230 * STEP);
  ball.x += ball.vx * STEP;
  ball.y += ball.vy * STEP;
  if (ball.x < R || ball.x > WIDTH - R) {
    ball.x = clamp(ball.x, R, WIDTH - R);
    ball.vx *= -.72;
  }
  if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy) * .48; }
  let hit = false;
  PEGS.forEach(([x, y, r], i) => {
    const dx = ball.x - x, dy = ball.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= r + R) return;
    const nx = d ? dx / d : 1, ny = d ? dy / d : 0;
    ball.x = x + nx * (r + R); ball.y = y + ny * (r + R);
    const speed = ball.vx * nx + ball.vy * ny;
    if (speed < 0) {
      ball.vx -= 1.63 * speed * nx;
      ball.vy -= 1.63 * speed * ny;
      // Deliberate slope bias clears perfectly centered bumper traps.
      if (Math.abs(nx) < .18) ball.vx += i % 2 ? 33 : -33;
      if (!ball.hits.has(i)) { ball.hits.add(i); hit = true; }
    }
  });
  return { hit, landed: ball.y >= END, expired: ball.time >= 12 };
}
export function scoreDrop(bay, target, hits, streak) {
  const landed = bay >= 0;
  const bull = landed && bay === target;
  const nextStreak = bull ? streak + 1 : 0;
  return { bull, streak: nextStreak, points: (landed ? (bull ? 300 : 70) : 0) + hits * 30 + (bull ? (nextStreak - 1) * 100 : 0) };
}
const bayOf = (x) => clamp(Math.floor(x / 64), 0, 4);
const bayName = (i) => 'ABCDE'[i];

export function mountSalvage({ mount, best, record, track, vibrate, beep, daily, paint, challenge }) {
  const contract = daily?.bays || CONTRACT;
  const key = daily?.key || ID;
  const results = [];
  mount.innerHTML = `
  <section class="salvage" aria-label="Tidal Salvage">
    <div class="salvage-head"><p>CLAWCADE / DEEP SEA WORKS</p><strong>THE DROP RIG</strong></div>
    <div class="salvage-instruments">
      <div><span>SALVAGE</span><b id="salScore">0</b></div>
      <div><span>DROP</span><b id="salDrop">1 / 5</b></div>
      <div><span>LOCAL BEST</span><b id="salBest">0</b></div>
    </div>
    <canvas id="salBoard" width="320" height="360" aria-label="Salvage board with bumpers and five lettered landing bays"></canvas>
    <p id="salStatus" role="status" aria-atomic="true"></p>
    <label class="salvage-rail"><span>Launch rail</span><input id="salAim" type="range" min="14" max="306" value="160"></label>
    <div class="salvage-controls">
      <button id="salLeft" aria-label="Steer left">◀</button>
      <button id="salAction">Drop capsule</button>
      <button id="salRight" aria-label="Steer right">▶</button>
    </div>
    <p class="salvage-help">Aim on the rail, then drop. Hold ◀ / ▶ to steer. Each fresh bumper is +30; hit the gold bay for +300 and chain gold bays for streak bonuses.</p>
  </section>`;
  const get = (id) => mount.querySelector('#' + id);
  const [board, status, aim, left, action, right] = ['salBoard', 'salStatus', 'salAim', 'salLeft', 'salAction', 'salRight'].map(get);
  const help = mount.querySelector('.salvage-help');
  const share = document.createElement('button');
  const copy = document.createElement('textarea');
  if (daily) {
    mount.querySelector('section').setAttribute('aria-label','Daily Tide');
    mount.querySelector('.salvage-head p').textContent = daily.date + ' UTC';
    mount.querySelector('.salvage-head strong').textContent = contract.map(bayName).join(' → ');
    help.textContent = 'Gold bay +300 · consecutive gold +100 per streak step · new bumper +30 · pink ★ extra +200.';
    share.textContent = 'Challenge friends ↗';
    share.style.cssText = 'background:#ffcb72;color:#151b35;border:0;border-radius:10px;min-height:44px;font-weight:bold';
    copy.readOnly = true;
    copy.setAttribute('aria-label','Copy challenge');
    share.hidden = copy.hidden = true;
    help.before(share, copy);
    share.onclick = async () => {
      const text = challenge(daily,total,results);
      try {
        if (navigator.share) { await navigator.share({text}); return; }
      } catch (err) { if (err.name === 'AbortError') return; }
      try {
        await navigator.clipboard.writeText(text);
        share.textContent = 'Challenge copied ✓';
      } catch {
        copy.value = text; copy.hidden = false; copy.select();
      }
    };
  }
  const ctx = board.getContext('2d');
  if (!ctx) { status.textContent = 'This browser could not open the salvage board.'; action.disabled = true; left.disabled = true; right.disabled = true; aim.disabled = true; return () => {}; }
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  board.width = WIDTH * dpr; board.height = HEIGHT * dpr;
  ctx.scale(dpr, dpr);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let ball, index, total, streak, phase, landing, frame, last, debt, trail = [];
  const pressed = new Map();
  const target = () => contract[Math.min(index, contract.length - 1)];
  const steer = () => clamp([...pressed.values()].reduce((a, b) => a + b, 0), -1, 1);
  function text(value, x, y, color, font = 'bold 12px system-ui') {
    ctx.fillStyle = color; ctx.font = font; ctx.textAlign = 'center'; ctx.fillText(value, x, y);
  }
  function circle(x, y, r, fill, stroke) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function draw() {
    const water = ctx.createLinearGradient(0, 0, 0, 360);
    water.addColorStop(0, '#142e3a'); water.addColorStop(1, '#080f1c');
    ctx.fillStyle = water; ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#a3cdd21b'; ctx.beginPath();
    for (let x = 20; x < 320; x += 20) { ctx.moveTo(x, 0); ctx.lineTo(x, END); }
    for (let y = 47; y < END; y += 20) { ctx.moveTo(0, y); ctx.lineTo(320, y); }
    ctx.stroke();
    ctx.fillStyle = '#6aa9ab'; ctx.fillRect(12, 11, 296, 2);
    if (phase === 'aim') {
      ctx.setLineDash([3, 5]); ctx.strokeStyle = '#6ce4d2';
      ctx.beginPath(); ctx.moveTo(ball.x, 38); ctx.lineTo(ball.x, 57); ctx.stroke(); ctx.setLineDash([]);
    }
    const turn = phase === 'done' || phase === 'between' ? index - 1 : index;
    if (daily) paint(ctx,ball,daily.stars[turn],phase,contract[turn],circle,text);
    else PEGS.forEach(([x, y, r], i) => {
      const hit = ball.hits.has(i);
      circle(x, y, r, hit ? '#624126' : '#143b47', hit ? '#ffc76c' : '#43818b');
      circle(x, y, r - 4, hit ? '#ffbf67' : '#286474');
      circle(x - 2, y - 2, 2, hit ? '#fff1cd' : '#8bddda');
    });
    CONTRACT.forEach((_, i) => {
      const active = i === (phase === 'aim' || phase === 'fall' ? target() : landing?.target);
      const caught = (phase === 'between' || phase === 'done') && landing?.bay === i;
      ctx.fillStyle = active ? '#ffc56a' : caught ? '#8df3df' : '#4b7581';
      ctx.fillRect(i * 64 + 2, END, 60, 2);
      ctx.fillStyle = active ? '#4d3822' : caught ? '#17453f' : '#132832';
      ctx.fillRect(i * 64 + 2, END + 2, 60, 42);
      text(bayName(i), i * 64 + 32, END + 20, active ? '#fff1cf' : '#d7eeed');
      text(active ? 'TARGET' : caught ? 'LANDED' : '•', i * 64 + 32, END + 33, active ? '#ffd286' : '#acd3d1', 'bold 8px monospace');
    });
    if (!reduced.matches) trail.forEach(([x, y], i) => circle(x, y, 2 + i / 3, `rgba(103,241,216,${(i + 1) / 24})`));
    circle(ball.x, Math.min(ball.y, END + 7), R, '#8df3df', '#e0fff4');
    circle(ball.x - 2, Math.min(ball.y, END + 7) - 2, 2.5, '#f6fff1');
  }
  function update(message) {
    get('salScore').textContent = total;
    get('salBest').textContent = best(key);
    get('salDrop').textContent = `${phase === 'between' ? index : Math.min(index + 1, 5)} / 5`;
    if (daily) {
      share.hidden = phase !== 'done';
      get('salDrop').textContent = results.join('') + '·'.repeat(5-results.length);
      get('salDrop').style.fontSize = '.86rem';
      if (phase === 'aim') message = 'Drop '+(index+1)+' → gold '+bayName(target())+' · Tap board to aim, then drop.';
      if (phase === 'fall') message = 'Hold ◀ or ▶ to steer to '+bayName(target())+(ball.hits.has(daily.stars[index])?' · ★ +200!':' · Chase the pink ★');
    }
    status.textContent = message;
    aim.disabled = phase !== 'aim';
    left.disabled = right.disabled = phase !== 'fall';
    action.disabled = phase === 'fall';
    action.textContent = ({ aim: 'Drop capsule', fall: 'Descending…', between: 'Next drop', done: 'Run it back' })[phase];
    draw();
  }
  function next() {
    phase = 'aim'; landing = null; trail = []; aim.value = 160;
    ball = createCapsule(Number(aim.value));
    update(`Contract: bay ${bayName(target())} · aim, then drop.`);
  }
  function reset() {
    results.length = 0; copy.hidden = true; share.textContent = 'Challenge friends ↗';
    index = total = streak = 0; next(); }
  function finish(expired) {
    const bay = expired ? -1 : bayOf(ball.x), wanted = target();
    const result = scoreDrop(bay, wanted, ball.hits.size, streak);
    if (daily && expired) {
      pressed.clear(); next(); status.textContent = 'Jammed! Free retry · aim for '+bayName(wanted); return;
    }
    const prize = daily && ball.hits.has(daily.stars[index]);
    if (prize) result.points += 200;
    if (daily) results.push(result.bull ? prize ? '🌟' : '🟡' : prize ? '🟣' : '⚪');
    landing = { bay, target: wanted };
    total += result.points; streak = result.streak; index++;
    pressed.clear(); trail = [];
    phase = index < CONTRACT.length ? 'between' : 'done';
    const personal = phase === 'done' && record(key, total);
    if (phase === 'done') track('round_end', { game: key, score: total, personalBest: personal });
    vibrate(result.bull ? 'heavy' : 'medium'); beep(result.bull ? 720 : 330, .14);
    const label = expired ? 'Capsule jammed' : result.bull ? `Target hit${streak > 1 ? ` ×${streak}` : ''}` : `Bay ${bayName(bay)}`;
    if (daily) {
      const delta = Math.abs(bay-wanted);
      const why = result.bull ? 'Gold '+bayName(bay)+' ×'+streak : bayName(bay)+' · '+delta+' '+(bay<wanted?'left':'right')+' of '+bayName(wanted);
      update(why+(prize?' ★':'')+' · +'+result.points+(phase==='done'?(personal?' · NEW BEST':' · FINISH'):''));
    } else update(`${label} · +${result.points} · ${ball.hits.size} bumpers${phase === 'done' ? personal ? ' · NEW BEST' : ' · RUN COMPLETE' : ''}`);
    action.focus({ preventScroll: true });
  }
  function tick(now) {
    // Do not simulate missed time after a backgrounded tab resumes.
    debt += Math.min(.05, (now - last) / 1000); last = now;
    while (phase === 'fall' && debt >= STEP) {
      debt -= STEP;
      const event = stepCapsule(ball, steer());
      if (daily && event.hit && ball.hits.has(daily.stars[index])) status.textContent = '★ +200! Hold ◀ / ▶ for gold '+bayName(target());
      if (event.hit) { vibrate('light'); beep(190 + 27 * ball.hits.size, .055); }
      if (event.landed || event.expired) { finish(!event.landed); return; }
    }
    if (!reduced.matches) { trail.push([ball.x, ball.y]); if (trail.length > 8) trail.shift(); }
    else trail = [];
    draw(); frame = requestAnimationFrame(tick);
  }
  function act() {
    if (phase === 'done') { reset(); return; }
    if (phase === 'between') { next(); return; }
    if (phase !== 'aim') return;
    phase = 'fall'; last = performance.now(); debt = 0;
    vibrate('medium'); beep(270, .06);
    update(`Steer toward bay ${bayName(target())}.`);
    frame = requestAnimationFrame(tick);
  }
  function position(x) { aim.value = x; ball = createCapsule(Number(aim.value)); draw(); }
  aim.oninput = () => position(Number(aim.value));
  board.onpointerdown = (e) => {
    if (phase !== 'aim' || e.button !== 0) return;
    const rect = board.getBoundingClientRect();
    position(Math.round((e.clientX - rect.left) * WIDTH / rect.width));
  };
  action.onclick = act;
  for (const [button, dir] of [[left, -1], [right, 1]]) {
    button.onpointerdown = (e) => {
      if (phase !== 'fall' || e.button !== 0) return;
      button.setPointerCapture(e.pointerId); pressed.set(e.pointerId, dir);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = (e) => pressed.delete(e.pointerId);
    button.onkeydown = (e) => {
      if (phase === 'fall' && [' ', 'Enter'].includes(e.key)) { e.preventDefault(); pressed.set(e.code, dir); }
    };
  }
  const keyboard = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (phase === 'aim' && e.target === aim) return;
    if (phase !== 'aim' && phase !== 'fall') return;
    e.preventDefault();
    const dir = e.key === 'ArrowLeft' ? -1 : 1;
    if (phase === 'fall') pressed.set(e.code, dir);
    else position(Number(aim.value) + dir * 8);
  };
  const release = (e) => pressed.delete(e.code);
  const clear = () => pressed.clear();
  window.addEventListener('keydown', keyboard);
  window.addEventListener('keyup', release);
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', clear);
  reset();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', keyboard);
    window.removeEventListener('keyup', release);
    window.removeEventListener('blur', clear);
    document.removeEventListener('visibilitychange', clear);
  };
}
