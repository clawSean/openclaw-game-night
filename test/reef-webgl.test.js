import test from 'node:test';
import assert from 'node:assert/strict';
import { bays, flight, voyage, settle } from '../src/riptide-run.js';
import { camera } from '../src/reef-gl.js';

test('same aim: skim crashes, one rebound takes gold; open water cannot fake a bank', () => {
  const b = bays[0],
    aim = [5.7, 5.4];
  const skim = flight(b, b.start, aim, false);
  const bank = flight(b, b.start, aim, false, true);
  assert.ok(skim.at(-1).hit);
  assert.equal(bank.filter((f) => f.bounce).length, 1);
  assert.equal(settle(voyage(), bank).score, 100);
  const miss = settle(voyage(), flight(b, b.start, b.gold, false, true));
  assert.equal(miss.shots, 9);
  assert.equal(miss.score, 0);
  assert.deepEqual(miss.pos, b.start);
});

test('fixed-step gravity and drag: apex at half-time, skim coasts to rest', () => {
  const b = bays[0],
    target = [2, 6];
  const arc = flight(b, b.start, target, true),
    coast = flight(b, b.start, target, false);
  assert.ok(Math.abs(arc[60].z - 2.55) < 1e-8);
  assert.ok(arc[120].z < 1e-8);
  assert.ok(coast[60].p[1] < arc[60].p[1]);
  assert.ok(Math.abs(coast[120].p[1] - 6) < 1e-8);
});

test('aiming inverts the perspective water plane at phone and desktop ratios', () => {
  for (const [w, h] of [
    [320, 432],
    [390, 632],
    [1280, 632],
  ]) {
    const cam = camera(w, h);
    for (let x = 0; x <= 10; x++)
      for (let y = 0; y <= 12; y++) {
        const [u, v] = cam.project([x, y]);
        assert.ok(u >= 0 && u < w && v >= 0 && v < h);
        const [a, b] = cam.pick(u / w, v / h);
        assert.ok(Math.hypot(a - x, b - y) < 1e-8);
      }
  }
});

test('riptide pushes a surface shot east, but a vault clears it', () => {
  const b = bays[0],
    goal = [2, 6];
  const coast = flight(b, b.start, goal, false),
    arc = flight(b, b.start, goal, true);
  assert.ok(coast.at(-1).p[0] > 2.03);
  assert.equal(arc.at(-1).p[0], 2);
});
