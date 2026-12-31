// Hand-built low-poly diorama. Geometry is batched by lifetime, not by material.
const { sin, cos, PI } = Math,
  tau = 2 * PI;
const rgb = (n) => [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
const tint = (c, k) => rgb(c).map((x) => x * k);
const at = ([x, y, z], a, r, h = 0) => [x + r * cos(a), y + r * sin(a), z + h];

class Mesh {
  v = [];
  tri(a, b, c, color) {
    const k = typeof color === 'number' ? rgb(color) : color;
    this.v.push(...a, ...k, ...b, ...k, ...c, ...k);
  }
  quad(a, b, c, d, k) {
    this.tri(a, b, c, k);
    this.tri(c, d, a, k);
  }
  // Ruled surfaces between horizontal loops. Each band gets distinct sun-facing facets.
  band(p, r, q, s, col, n = 10, warp = () => 1) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n;
      const k =
        0.84 - 0.19 * cos(a + 0.3) - 0.14 * sin(a + 0.3) + 0.05 * sin(i * 17);
      this.quad(
        at(p, a, r * warp(i)),
        at(p, b, r * warp((i + 1) % n)),
        at(q, b, s * warp((i + 1) % n)),
        at(q, a, s * warp(i)),
        tint(col, k),
      );
    }
  }
  disc(p, r, col, inner = 0, n = 24) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        b = (tau * (i + 1)) / n;
      this.quad(
        at(p, a, r),
        at(p, b, r),
        at(p, b, inner),
        at(p, a, inner),
        col,
      );
    }
  }
  gem(p, r, col, n = 9) {
    let q = at(p, 0, 0, -r),
      s = 0;
    for (let j = 1; j <= 5; j++) {
      const h = at(p, 0, 0, -r * cos((PI * j) / 5)),
        u = r * sin((PI * j) / 5);
      this.band(q, s, h, u, col[j - 1], n);
      q = h;
      s = u;
    }
  }
}
const leaf = [0x105156, 0x087564, 0x17a363, 0x75d647, 0xd3ee56];
const coral = [0x692453, 0xa22f58, 0xe33c45, 0xff7149, 0xffb264];
const chalk = [0x5198ab, 0x96dfe2, 0xf0fff3, 0xffffff, 0xffffff];

function palm(m, p, h, a) {
  const bend = at(p, a, h * 0.15, h * 0.58),
    top = at(p, a, h * 0.35, h);
  m.band(p, h * 0.067, bend, h * 0.045, 0x9a4d39, 7);
  m.band(bend, h * 0.05, top, h * 0.03, 0xf69e53, 7);
  for (let i = 0; i < 9; i++) {
    const d = a + i * 2.4,
      r = h * (0.49 + 0.19 * sin(7 * i));
    const spine = at(top, d, r * 0.46, h * 0.16),
      tip = at(top, d, r, h * (0.1 - 0.33 * (i % 2)));
    for (const side of [-1, 1]) {
      const k = at(spine, d + (side * PI) / 2, h * 0.12, -h * 0.07);
      m.tri(top, k, spine, leaf[(i % 3) + (side > 0 ? 2 : 1)]);
      m.tri(spine, k, tip, leaf[(i % 3) + (side > 0 ? 1 : 0)]);
    }
  }
}

function stack(m, x, y, r, h, seed, reef, shoulder) {
  const n = 13,
    warp = (i) => 1 + (reef ? 0.056 : 0.19) * sin(i * 17 + seed);
  let prev = [x, y, -0.2],
    rad = r;
  const rock = reef
    ? [0x482142, 0x912750, 0xdf4246, 0xff8054, 0xffbf74]
    : [0x2e3857, 0x52446a, 0x96616a, 0xf2ae78, 0xffde98];
  for (const [i, t] of [0.12, 0.26, 0.66, 0.82, 1].entries()) {
    const q = [x, y, t * h],
      s = r * (reef ? shoulder(t * h) : [1, 0.95, 0.79, 0.83, 0.69][i]);
    m.band(prev, rad, q, s, rock[i], n, warp);
    prev = q;
    rad = s;
  }
  m.band(prev, rad, [x, y, h + 0.015], 0, reef ? 0xff8962 : 0x67cd60, n, warp);
  if (reef) {
    // Tube sponges, glowing tips, barnacles. Keep collision shoulders readable.
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + seed,
        w = r * (0.08 + 0.04 * cos(3 * i)),
        p = at(prev, a, i * 0.08, -0.04);
      const top = at(p, a, 0.05, 0.15 + 0.13 * cos(i));
      m.band(p, w * 0.66, top, w, 0xf94650, 7);
      m.disc(top, w, 0xffd77d, 0, 7);
      m.disc(at(top, 0, 0, 0.004), w * 0.64, 0xa01c49, 0, 7);
      m.gem(at([x, y, 0.22], a, r * 0.94), r * 0.14, coral, 6);
    }
  } else {
    for (let i = 0; i < 7; i++)
      m.gem(
        at(prev, i * 2.4, r * 0.52),
        r * (0.2 + 0.07 * sin(i * 3.3)),
        leaf,
        7,
      );
    palm(m, prev, Math.min(3, r * 1.28), seed);
    if (r > 1.8) palm(m, at(prev, seed + PI, r * 0.5), 1.68, seed + PI);
  }
}

const waters = [
  [0x063785, 0x29eaca, 0xffe1a4],
  [0x182e76, 0x63d4ff, 0xffb088],
  [0x24134b, 0x338bc0, 0xff7390],
];
export function course(bay, index, shoulder) {
  const m = new Mesh();
  const [deep, shoal, mist] = waters[index].map(rgb);
  m.quad([-1, -1, 0], [-1, 1, 0], [1, 1, 0], [1, -1, 0], [-2, 0, 0]);
  m.quad([-90, -90, 0], [-90, 90, 0], [90, 90, 0], [90, -90, 0], [-1, 0, 0]);
  bay.reef.forEach(([x, y, r], i) =>
    stack(m, x, y, r, 1.22, i, true, shoulder),
  );
  for (let i = 0; i < 19; i++) {
    const a = (i * tau) / 19 + 0.22 * index;
    stack(
      m,
      5 + 12 * cos(a),
      5 + 15 * sin(a),
      2.9 + sin(i * 7),
      1.7 + 1.4 * cos(i * 7 + index),
      i * 2,
      false,
    );
  }
  for (const [i, [x, y, r, h]] of [
    [-2, 2, 1.8, 1],
    [12, 4, 1.72, 0.68],
    [-2, 10, 1.76, 0.6],
    [12, 12, 1.58, 0.84],
    [2, -4, 2.74, 0.83],
    [8, -5, 3, 1.75],
  ].entries()) {
    stack(m, x, y, r, h, i * 3 + index, false);
  }
  // A striped lighthouse on the headland.
  const base = [8, -5, 1.76];
  let p = base;
  for (let j = 0; j < 5; j++) {
    const q = at(p, 0, 0, 0.64);
    m.band(p, 0.74 - 0.07 * j, q, 0.67 - 0.07 * j, j % 2 ? 0xf53d37 : 0xfff0cc);
    p = q;
  }
  m.band(p, 0.65, at(p, 0, 0, 0.2), 0.65, 0x183655);
  m.band(at(p, 0, 0, 0.2), 0.4, at(p, 0, 0, 0.8), 0.4, 0xffdd57);
  m.band(at(p, 0, 0, 0.8), 0.65, at(p, 0, 0, 1.36), 0, 0xf94135);
  return [m.v, bay.reef, { deep, shoal, mist }];
}
function pearl(m, [x, y], z, sky, t) {
  const p = [x, y, z + 0.064 * sin(t * 2)],
    c = sky ? 0xee86ff : 0xffd130;
  m.disc([x, y, 0.02], 0.45, 0x095372);
  m.disc([x, y, 0.03], 0.78, c, 0.72);
  m.gem(
    p,
    0.48,
    sky
      ? [0x4f177f, 0x911df5, 0xd440ff, 0xf89eff, 0xffdbff]
      : [0xe25d09, 0xff9106, 0xffbc00, 0xffe428, 0xfff79c],
    13,
  );
  m.gem([x - 0.17, y + 0.11, p[2] + 0.4], 0.12, chalk, 6);
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36,
      b = (tau * (i + 1)) / 36;
    const v = (u, r) => [
      x + r * cos(u),
      y + r * sin(u) * 0.59,
      p[2] - r * sin(u) * 0.81,
    ];
    m.quad(
      v(a, 0.63),
      v(b, 0.63),
      v(b, 0.56),
      v(a, 0.56),
      i % 9 ? 0xffffff : c,
    );
  }
  for (let i = 0; i < 4; i++)
    m.gem(at(p, t + i * 1.57, 0.78, 0.28 * sin(3 * t + i)), 0.067, chalk, 5);
}

function dock(m, [x, y], open, t) {
  const p = [x, y, 0.028],
    k = open ? 0x62ffae : 0xffeadd;
  m.disc(p, 1.15, 0x0a5059);
  m.disc([x, y, 0.04], 1.15, k, 0.99);
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18;
    const A = at(p, a, 1.13),
      B = at(A, 0, 0, 0.29);
    if (i % 3 === 0) {
      m.band(A, 0.091, B, 0.09, 0x652d23);
      m.disc(B, 0.098, k);
    }
  }
  const f = [x, y - 1.1, 2.05];
  m.band([x, y - 1.1, 0], 0.057, f, 0.045, 0xfff8da);
  m.tri(
    f,
    [x, y - 1.1, 1.35],
    [x + 0.91, y - 1.1 + sin(t * 4) * 0.16, 1.74],
    open ? 0x96ff28 : 0xff4630,
  );
  if (open) {
    const r = 0.3 + 0.68 * (t % 1);
    m.disc([x, y, 0.052], r, k, r - 0.05);
  } else {
    m.disc([x, y - 0.11, 0.07], 0.287, 0xffd766, 0.185);
    m.quad(
      [x - 0.31, y - 0.08, 0.09],
      [x + 0.31, y - 0.08, 0.09],
      [x + 0.31, y + 0.46, 0.09],
      [x - 0.31, y + 0.46, 0.09],
      0xffd766,
    );
  }
}

function rider(m, p, a) {
  // A little hermit crab on a white board.
  const local = (x, y, h) => [
    p[0] + x * sin(a) + y * cos(a),
    p[1] - x * cos(a) + y * sin(a),
    p[2] + h,
  ];
  for (let i = 0; i < 16; i++) {
    const q = (j, h) =>
      local(0.39 * cos((j * PI) / 8), 0.7 * sin((j * PI) / 8), h);
    m.quad(q(i, 0), q(i + 1, 0), q(i + 1, 0.16), q(i, 0.16), 0x123354);
    m.tri(
      q(i, 0.16),
      q(i + 1, 0.16),
      local(0, 0, 0.18),
      i % 3 ? 0xf3ff17 : 0xffffff,
    );
  }
  m.gem(
    local(0, -0.09, 0.39),
    0.335,
    [0x331466, 0xea1142, 0xff2747, 0xff6243, 0xffb463],
  );
  m.disc(local(0, 0, 0.18), 0.41, 0xfaff76, 0.36);
  for (const sign of [-1, 1]) {
    m.gem(local(sign * 0.36, 0.16, 0.41), 0.171, coral, 7);
    const eye = local(sign * 0.145, 0.11, 0.63);
    m.gem(eye, 0.125, chalk, 7);
    m.gem(
      [eye[0], eye[1] + 0.046, eye[2] + 0.075],
      0.079,
      Array(5).fill(0x11263d),
      7,
    );
  }
}

export function actors(bay, state, path, progress, time, mode) {
  const m = new Mesh(),
    i = progress === null ? 0 : Math.round(progress * (path.length - 1)),
    frame = path[i];
  dock(m, bay.dock, state.gold, time);
  if (!state.gold) pearl(m, bay.gold, 0.57, false, time);
  if (!state.sky) pearl(m, bay.sky, 2.55, true, time);
  const last = path.at(-1),
    bad = last.hit || last.missedBank;
  const ink = bad
    ? 0xff4926
    : mode === 'bank'
      ? 0xffce31
      : mode === 'vault'
        ? 0xf979ff
        : 0x95ffdb;
  if (!state.result) {
    const p = [...last.p, last.z + 0.125];
    m.disc(p, 0.46, 0x11233d, 0.29);
    m.disc(at(p, 0, 0, 0.015), 0.407, ink, 0.34);
    if (bad)
      for (const a of [PI / 4, -PI / 4])
        m.quad(
          ...[a - 0.14, a + 0.14, a + PI - 0.14, a + PI + 0.14].map((v) =>
            at(p, v, 0.32, 0.02),
          ),
          0xff5437,
        );
  }
  if (progress === null && !state.result) {
    let marker = path[0];
    for (let j = 1; j < path.length; j++) {
      const f = path[j],
        q = path[j - 1];
      if (f.bounce) m.disc([...f.p, 0.1], 0.35, 0xffd530, 0.24);
      const a = Math.atan2(f.p[1] - q.p[1], f.p[0] - q.p[0]);
      const A = [...q.p, q.z + 0.17],
        B = [...f.p, f.z + 0.17];
      const ribbon = (r, k, h) =>
        m.quad(
          at(A, a - PI / 2, r, h),
          at(A, a + PI / 2, r, h),
          at(B, a + PI / 2, r, h),
          at(B, a - PI / 2, r, h),
          k,
        );
      ribbon(0.083, 0x06324c, 0);
      ribbon(0.052, ink, 0.009);
      if (
        Math.hypot(f.p[0] - marker.p[0], f.p[1] - marker.p[1], f.z - marker.z) <
        0.59
      )
        continue;
      if (f.z > 0.4) m.disc([...f.p, 0.02], 0.065, 0x085171, 0, 6);
      m.tri(
        at(B, a, 0.14, 0.03),
        at(B, a - 2.25, 0.16, 0.03),
        at(B, a + 2.25, 0.16, 0.03),
        0xffffff,
      );
      marker = f;
    }
  } else if (progress !== null) {
    for (let j = i - 1; j >= Math.max(0, i - 25); j -= 2) {
      const f = path[j];
      m.gem([...f.p, f.z + 0.12], 0.17 * (1 - (i - j) / 26), chalk, 5);
    }
    for (let z = 0.14; z < frame.z; z += 0.22)
      m.gem([...frame.p, z], 0.04, chalk, 5);
  }
  const [x, y] = frame.p;
  const dir = path[Math.min(path.length - 1, i + 1)],
    from = path[Math.max(0, i - 1)];
  m.disc([x + 0.06, y + 0.06, 0.056], 0.44, 0x095068);
  if (frame.z > 0.2) m.disc([x, y, 0.065], 0.47, 0xfaff76, 0.43);
  rider(
    m,
    [x, y, 0.095 + frame.z + 0.042 * sin(time * 3)],
    Math.atan2(dir.p[1] - from.p[1], dir.p[0] - from.p[0]),
  );
  return m.v;
}
