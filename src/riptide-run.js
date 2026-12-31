import { camera, renderer } from './reef-gl.js';
import { course, actors } from './reef-art.js';
import { ui } from './reef-ui.js';
// World coordinates: x east, y south, z altitude. Tapered reef collision and rendering share a shoulder profile.
export const bays = [
  {
    name: 'Sunbreak',
    start: [2, 11],
    gold: [2, 7],
    sky: [5, 4],
    dock: [8, 2],
    reef: [
      [5, 4, 1.22],
      [5.6, 8, 1.45],
      [8.8, 6.6, 0.68],
      [1, 2, 0.65],
    ],
  },
  {
    name: 'Split fin',
    start: [8, 11],
    gold: [7, 3.6],
    sky: [7.6, 7],
    dock: [1.5, 2],
    reef: [
      [8, 7, 1.55],
      [5.2, 7.5, 1.24],
      [2.6, 8, 0.73],
      [4, 2.6, 1.12],
      [1.2, 5, 0.75],
    ],
  },
  {
    name: 'Needle eye',
    start: [2, 10.5],
    gold: [8.4, 7],
    sky: [5.8, 4.4],
    dock: [2, 1.6],
    reef: [
      [4.5, 9, 1.29],
      [1.6, 7, 0.96],
      [5.8, 4.4, 1.27],
      [8.7, 2, 0.88],
      [1, 4.6, 0.7],
    ],
  },
];
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const dist = ([x, y], [a, b]) => Math.hypot(x - a, y - b);
// The reef shoulder narrows above the breaker line. Shared with the mesh.
export function shoulder(z) {
  return (
    1 - 0.16 * Math.min(1, z / 0.94) - 0.26 * clamp((z - 0.94) / 0.28, 0, 1)
  );
}

// Fixed time of flight for a vault; a skim coasts against constant water drag.
// A bank exchanges range precision for one elastic deflection off a reef.
export function flight(bay, from, target, vault, bank = false) {
  const range = vault ? 5.6 : bank ? 9 : 7.3;
  const d = dist(from, target),
    length = Math.min(range, d);
  const duration = vault ? 1 : 0.74;
  const dt = duration / 120,
    g = 20.4;
  const speed = (length / duration) * (vault ? 1 : 2);
  const drag = vault ? 0 : speed / duration;
  let vx = ((target[0] - from[0]) * speed) / (d || 1),
    vy = ((target[1] - from[1]) * speed) / (d || 1),
    vz = vault ? (g * duration) / 2 : 0;
  let [x, y] = from,
    z = 0,
    bounced = false;
  const path = [];
  for (let i = 0; i <= 120; i++) {
    let hit = false,
      bounce = false;
    for (const [a, b, r] of bay.reef) {
      const l = Math.hypot(x - a, y - b);
      const radius = r * shoulder(z) + 0.29;
      if (z >= 1.22 || l >= radius) continue;
      if (!bank || bounced || !l) {
        hit = true;
        break;
      }
      const nx = (x - a) / l,
        ny = (y - b) / l;
      const normal = vx * nx + vy * ny;
      vx -= 1.88 * normal * nx;
      vy -= 1.88 * normal * ny;
      x = a + nx * (radius + 0.002);
      y = b + ny * (radius + 0.002);
      bounce = bounced = true;
    }
    const edge = x < 0 || x > 10 || y < 0 || y > 12;
    const p = [clamp(x, 0, 10), clamp(y, 0, 12)];
    path.push({
      p,
      z,
      hit,
      bounce,
      gold: Math.hypot(dist(p, bay.gold), z) < 0.84,
      sky: Math.hypot(dist(p, bay.sky), z - 2.55) < 0.87,
    });
    if (hit || edge) break;
    const scale = Math.max(0, 1 - (drag * dt) / (Math.hypot(vx, vy) || 1));
    // The mint stream painted by the water shader carries surface shots east.
    const cross = y - 9.5 - 0.92 * Math.sin(0.87 * x);
    const current = vault ? 0 : 0.85 * Math.exp(-4 * cross * cross);
    x += ((vx * (1 + scale)) / 2 + current) * dt;
    y += (vy * dt * (1 + scale)) / 2;
    vx *= scale;
    vy *= scale;
    if (vault) {
      z = Math.max(0, z + vz * dt - (g * dt * dt) / 2);
      vz -= g * dt;
    }
  }
  // A straight bank must actually bank; otherwise it supplants the skim.
  if (bank && !bounced) path.at(-1).missedBank = true;
  return path;
}
export function voyage() {
  return {
    bay: 0,
    pos: bays[0].start,
    shots: 10,
    gold: false,
    sky: false,
    bonus: 0,
    score: 0,
    result: '',
  };
}
export function settle(state, path) {
  const s = { ...state, shots: state.shots - 1 };
  const last = path.at(-1),
    bay = bays[s.bay];
  s.note = 'Reef strike! Shot lost.';
  if (last.missedBank) s.note = 'No bank! Shot lost.';
  if (!last.hit && !last.missedBank) {
    s.pos = last.p;
    s.note = 'Aim your next shot.';
    if (!s.sky && path.some((f) => f.sky)) {
      s.sky = true;
      s.bonus++;
      s.score += 150;
      s.note = 'Sky pearl +150!';
    }
    if (!s.gold && path.some((f) => f.gold)) {
      s.gold = true;
      s.score += 100;
      s.note = !state.sky && s.sky ? 'Gold + sky +250!' : 'Gold +100!';
    }
    if (dist(s.pos, bay.dock) <= 1.15) {
      if (!s.gold) s.note = 'Dock locked.';
      else {
        s.score += 300;
        if (s.bay === bays.length - 1) {
          s.result = 'won';
          s.score += 300 + s.shots * 30;
        } else {
          s.pos = bays[++s.bay].start;
          s.gold = s.sky = false;
          s.note = 'Docked +' + (s.score - state.score) + '!';
        }
      }
    }
  }
  if (!s.shots && !s.result) s.result = 'lost';
  return s;
}
export function mountRun({ mount, record, track }) {
  mount.innerHTML = ui;
  const $ = (sel) => mount.querySelector(sel),
    canvas = $('canvas');
  const skim = $('[data-skim]'),
    jump = $('[data-vault]'),
    bank = $('[data-bank]'),
    go = $('[data-start]');
  const key = 'clawcade:riptide-run:skips-v1';
  let best = 0;
  try {
    best = Number(localStorage.getItem(key)) || 0;
  } catch {}
  let s = voyage(),
    target = [2, 5.5],
    mode = 'skim',
    path,
    launched = null,
    raf,
    started = performance.now(),
    scene,
    level = -1;
  let lastPaint = -Infinity;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update() {
    lastPaint = -Infinity;
    path = flight(
      bays[s.bay],
      s.pos,
      target,
      mode === 'vault',
      mode === 'bank',
    );
    const end = path.at(-1),
      bad = end.hit || end.missedBank;
    const busy = launched !== null;
    mount.dataset.mode = busy ? 'running' : s.result ? 'over' : 'aim';
    mount.dataset.score = s.score;
    $('header span').textContent = s.bay + 1 + '/3 · ' + bays[s.bay].name;
    $('strong').textContent = s.shots + ' shot' + (s.shots === 1 ? '' : 's');
    $('header b').textContent = s.score + ' pts';
    $('summary span').textContent = 'Best ' + best;
    for (const [btn, k] of [
      [skim, 'skim'],
      [jump, 'vault'],
      [bank, 'bank'],
    ]) {
      btn.setAttribute('aria-pressed', mode === k);
      btn.disabled = busy || !!s.result;
    }
    go.disabled = busy || (!s.result && dist(s.pos, target) < 0.18);
    go.textContent = s.result
      ? 'Replay'
      : busy
        ? 'Riding…'
        : bad
          ? 'Risk it'
          : 'Launch';
    $('.end').innerHTML = s.result
      ? (s.result === 'won' ? 'BAYS CLEARED' : 'OUT OF SHOTS') +
        '<em>' +
        s.score +
        ' pts</em><small>' +
        s.bonus +
        '/3 SKY PEARLS · BEST ' +
        best +
        '</small>'
      : '';
    const pickup = !s.gold && path.some((f) => f.gold),
      bonus = !s.sky && path.some((f) => f.sky);
    const hint = end.hit
      ? 'Blocked · Vault or bank off the reef.'
      : end.missedBank
        ? 'Bank needs a red reef.'
        : (pickup ? 'Gold +100 · ' : '') +
          (bonus ? 'Sky +150 · ' : '') +
          (dist(end.p, bays[s.bay].dock) <= 1.15
            ? s.gold || pickup
              ? 'Dock +300'
              : 'Dock locked'
            : dist(target, end.p) > 0.15 && mode !== 'bank'
              ? 'At max range'
              : s.gold
                ? 'Land at the flag.'
                : pickup
                  ? 'Unlock the flag.'
                  : 'Gold unlocks the flag.');
    $('output').textContent = s.result
      ? (s.result === 'won' ? 'All bays clear! ' : 'Out of shots! ') +
        s.score +
        ' pts · ' +
        s.shots +
        (s.shots === 1 ? ' shot left' : ' shots left')
      : busy
        ? 'Riding the current…'
        : s.shots === 10 && pickup && !bad && mode === 'skim'
          ? 'Tap to aim · Gold opens the flag. Vault for violet.'
          : (s.note && s.note !== 'Aim your next shot.'
              ? s.note + ' Next: '
              : '') + hint;
  }
  function launch() {
    if (go.disabled) return;
    if (s.result) {
      s = voyage();
      target = [2, 5.5];
      mode = 'skim';
      started = performance.now();
    } else launched = performance.now();
    update();
  }
  function finish(time) {
    launched = null;
    s = settle(s, path);
    target = s.gold ? bays[s.bay].dock : bays[s.bay].gold;
    mode = 'skim';
    if (s.result) {
      best = Math.max(best, s.score);
      try {
        localStorage.setItem(key, best);
      } catch {}
      try {
        record?.('riptide-run', s.score);
      } catch {}
      track?.('riptide-finish', {
        score: s.score,
        elapsed: (time - started) / 1000,
        won: s.result === 'won',
      });
    }
    update();
  }
  function frame(time) {
    // Limit ambient GPU load while waiting for the next shot.
    if (launched === null && time - lastPaint < (still ? 200 : 33)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    lastPaint = time;
    if (!scene) {
      try {
        scene = renderer(canvas);
      } catch (error) {
        console.error(error);
      }
      if (!scene) {
        window.removeEventListener('keydown', keys);
        mount.textContent =
          'Reef Golf needs WebGL. Open in a WebGL-capable browser.';
        return;
      }
    }
    let u = null;
    if (launched !== null) {
      u = clamp((time - launched) / (still ? 360 : 1320), 0, 1);
      if (u === 1) {
        finish(time);
        u = null;
      }
    }
    if (level !== s.bay) {
      level = s.bay;
      scene.course(...course(bays[level], level, shoulder));
    }
    const { width: w, height: h } = canvas.getBoundingClientRect();
    if (w && h) {
      const scale = Math.min(devicePixelRatio || 1, 2, 1280 / Math.max(w, h));
      if (
        canvas.width !== Math.round(w * scale) ||
        canvas.height !== Math.round(h * scale)
      ) {
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
      }
      const follow = still || u === null ? 0 : Math.sin(u * Math.PI) ** 2;
      const pos = path[Math.round((u || 0) * (path.length - 1))].p;
      const landing = path.at(-1);
      const focus = pos.map((v, j) => v + 0.26 * (landing.p[j] - v));
      const cam = camera(w, h, focus, follow, follow * 0.43);
      const [lx, ly] = cam.project(landing.p, landing.z + 0.12);
      const label = $('.landing');
      label.hidden = !!s.result;
      label.textContent = landing.hit
        ? 'REEF'
        : landing.missedBank
          ? 'NO BANK'
          : 'LAND';
      label.style.left =
        clamp(lx + (lx > w - 83 ? -45 : 45), 32, w - 32) + 'px';
      label.style.top = clamp(ly, 14, h - 14) + 'px';
      const flag = $('.flag');
      const [fx, fy] = cam.project(bays[level].dock, 1);
      flag.hidden = u === null || (fx > 0 && fx < w && fy > 0 && fy < h);
      flag.style.left = clamp(fx, 23, w - 23) + 'px';
      flag.style.top = clamp(fy, 23, h - 23) + 'px';
      flag.textContent =
        fx < 0 ? '◀ ⚑' : fx > w ? '⚑ ▶' : fy < 0 ? '▲ ⚑' : '▼ ⚑';
      const t = still ? 0 : time / 1000;
      scene.draw(cam, t, actors(bays[level], s, path, u, t, mode));
      mount.dataset.render = '1';
    }
    raf = requestAnimationFrame(frame);
  }
  const aim = (e) => {
    if (s.result || launched !== null) return;
    const r = canvas.getBoundingClientRect();
    target = camera(r.width, r.height)
      .pick((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)
      .map((v, i) => clamp(v, 0, i ? 12 : 10));
    s.note = '';
    update();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    aim(e);
  };
  canvas.onpointermove = (e) => {
    if (canvas.hasPointerCapture(e.pointerId)) aim(e);
  };
  function keys(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || launched !== null) return;
    if (
      e.target !== canvas &&
      e.target?.closest?.(
        'button,summary,input,select,textarea,a,[contenteditable]',
      )
    )
      return;
    const d = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      launch();
    } else if (
      !s.result &&
      (d || (!e.repeat && ['KeyV', 'KeyB'].includes(e.code)))
    ) {
      e.preventDefault();
      if (d)
        target = target.map((v, i) =>
          clamp(v + d[i] * (e.shiftKey ? 0.6 : 0.15), 0, i ? 12 : 10),
        );
      else {
        const k = e.code === 'KeyV' ? 'vault' : 'bank';
        mode = mode === k ? 'skim' : k;
      }
      s.note = '';
      update();
    }
  }
  for (const [btn, k] of [
    [skim, 'skim'],
    [jump, 'vault'],
    [bank, 'bank'],
  ])
    btn.onclick = () => {
      mode = k;
      s.note = '';
      update();
    };
  go.onclick = launch;
  window.addEventListener('keydown', keys);
  update();
  raf = requestAnimationFrame(frame);
  return () => {
    cancelAnimationFrame(raf);
    scene?.dispose();
    window.removeEventListener('keydown', keys);
    mount.replaceChildren();
  };
}
