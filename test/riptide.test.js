import test from 'node:test';
import assert from 'node:assert/strict';
import { bays, flight, settle, voyage } from '../src/riptide-run.js';
const route = [
  [2.6, 5],
  [8, 2, 1],
  [8, 9.8],
  [7, 4.2, 1],
  [1.5, 2, 1],
  [6.95, 7.9, 1],
  [8.1, 6.7],
  [3.7, 2.7, 1],
  [2, 1.6],
];
const play = (s, [x, y, v]) => settle(s, flight(bays[s.bay], s.pos, [x, y], v));
test('vault clears the same reef that blocks a skim and catches the airborne pearl', () => {
  const s = play(voyage(), route[0]);
  const crash = play(s, [8, 2]);
  assert.deepEqual(crash.pos, s.pos);
  assert.equal(crash.shots, 8);
  assert.equal(crash.score, 100);
  const jump = play(s, route[1]);
  assert.equal(jump.bay, 1);
  assert.equal(jump.bonus, 1);
});
test('all three sky pearls, spare shot and final shot settlement', () => {
  const win = route.reduce(play, voyage());
  assert.deepEqual(
    [win.result, win.shots, win.bonus, win.score],
    ['won', 1, 3, 1980],
  );
  const hit = [5.6, 8];
  const last = [hit, ...route].reduce(play, voyage());
  assert.equal(last.result, 'won');
  assert.equal(last.score, 1950);
  const loss = [hit, hit, ...route.slice(0, -1)].reduce(play, voyage());
  assert.equal(loss.result, 'lost');
  assert.equal(loss.score, 1350);
  assert.ok(loss.score < 1500);
});
test('locked dock and repeated gold do not pay', () => {
  const s = play({ ...voyage(), pos: [8, 4] }, [8, 2]);
  assert.equal(s.bay, 0);
  assert.equal(s.score, 0);
  const twice = [
    [2, 5],
    [2, 11],
  ].reduce(play, voyage());
  assert.equal(twice.score, 100);
});
