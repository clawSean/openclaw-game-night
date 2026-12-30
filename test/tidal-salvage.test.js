import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCapsule, stepCapsule, scoreDrop, CONTRACT } from '../public/games/tidal-salvage.js';

function run(x, steer = 0) {
  const b = createCapsule(x);
  let events = 0;
  for (let i = 0; i < 1500; i++) {
    const outcome = stepCapsule(b, steer);
    if (outcome.hit) events++;
    assert.ok(b.x >= 7.9 && b.x <= 312.1);
    if (outcome.landed || outcome.expired) {
      assert.equal(events, b.hits.size);
      return { b, outcome };
    }
  }
  assert.fail('drop must resolve');
}
test('Tidal Salvage runs are deterministic and each target has an achievable launch', () => {
  assert.deepEqual(run(160), run(160));
  const bays = new Set();
  for (let x = 14; x <= 306; x += 2) {
    const {b, outcome} = run(x);
    if (outcome.landed) bays.add(Math.floor(b.x / 64));
  }
  for (const target of CONTRACT) assert.ok(bays.has(target));
  assert.notEqual(run(160, -1).b.x, run(160, 1).b.x);
});
test('Tidal Salvage scores new bumper hits and uninterrupted target streaks', () => {
  assert.deepEqual(scoreDrop(2, 2, 3, 1), { bull: true, streak: 2, points: 490 });
  assert.deepEqual(scoreDrop(1, 2, 3, 1), { bull: false, streak: 0, points: 160 });
  assert.deepEqual(scoreDrop(-1, 2, 3, 1), { bull: false, streak: 0, points: 90 });
});
