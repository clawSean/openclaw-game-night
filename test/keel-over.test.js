import test from 'node:test';
import assert from 'node:assert/strict';
import { tilt, captain } from '../public/games/keel-over.js';

test('preview rejects occupied or impossible placements; diagonal slide preserves ownership', () => {
  const cargo = [{ x: -2, z: 2, player: 1 }];
  assert.equal(tilt(cargo, cargo[0], 0), null);
  assert.equal(tilt(cargo, { x: 0, z: 3 }, 0), null);
  const t = tilt(cargo, { x: -1, z: 1 }, 0);
  assert.deepEqual(t.after, [{ x: -2, z: 2, player: 0 }]);
  assert.deepEqual(t.lost, [{ x: -3, z: 3, player: 1 }]);
  assert.equal(cargo[0].x, -2);
});
test('2–4 captains can finish every turn without overlapping cargo', () => {
  for (let players = 2; players <= 4; players++) {
    let board = [];
    for (let turn = 0; turn < players * 5; turn++) {
      const player = turn % players,
        move = tilt(board, captain(board, player), player);
      assert.equal(move.after.length + move.lost.length, board.length + 1);
      assert.equal(new Set(move.after.map((c) => [c.x, c.z].join())).size, move.after.length);
      board = move.after;
    }
  }
});
test('ballast keeps an overloaded edge from making a slide unavoidable', () => {
  const b = [-1, 0, 1].map((z) => ({ x: 2, z, player: 0 }));
  assert.equal(tilt(b, { x: 0, z: 0 }, 1).dx, 0);
  assert.equal(tilt(b, { x: 1, z: 0 }, 1).dx, 1);
});

import { forecast, payout, standings } from '../public/games/keel-over.js';

test('double weight and tide independently change slide direction', () => {
  const load = { x: 2, z: -1 };
  assert.equal(tilt([], load, 0).dx, 0);
  const heavy = tilt([], { ...load, kind: 'iron' }, 0, { x: 0, z: -1 });
  assert.deepEqual([heavy.dx, heavy.dz], [1, -1]);
  assert.equal(heavy.lost.length, 1);
  assert.equal(tilt([], load, 0, { x: 1, z: 0 }).dx, 1);
});
test('a bolt stops the entire line but not the adjacent lane', () => {
  const board = [
    { x: 2, z: 0, kind: 'bolt', player: 0 },
    { x: 1, z: 0, player: 1 },
    { x: 2, z: 1, player: 1 },
  ];
  const t = tilt(board, { x: 0, z: 0 }, 1, { x: 1, z: 0 });
  assert.deepEqual(
    t.after.map((c) => c.x),
    [2, 1, 0],
  );
  assert.deepEqual(t.lost, [{ x: 3, z: 1, player: 1 }]);
});
test('stars bank separately; high values matter only at dock; deliveries break ties', () => {
  const sea = forecast(0, 0);
  const board = [
    { ...sea.stars[0], player: 0, kind: 'iron' },
    { x: 0, z: 0, player: 1, kind: 'bolt' },
  ];
  assert.deepEqual(payout(board, sea, 2, false), [2, 0]);
  assert.deepEqual(payout(board, sea, 2, true), [7, 1]);
  assert.deepEqual(standings([9, 9, 8], [3, 4, 7]), [1]);
  assert.deepEqual(standings([9, 9, 8], [4, 4, 7], [6, 5, 0]), [1]);
  assert.deepEqual(standings([9, 9, 8], [4, 4, 7]), [0, 1]);
});
test('all 12 courses support a full voyage for every crew size without overlap', () => {
  for (let seats = 2; seats <= 4; seats++)
    for (let course = 0; course < 12; course++)
      for (let leg = 0; leg < 3; leg++) {
        const stock = Array.from({ length: seats }, () => ({ iron: 2, bolt: 1 }));
        let board = [];
        for (let i = 0; i < seats * 6; i++) {
          const round = Math.floor(i / seats),
            sea = forecast(leg, round, course),
            p = (i + leg + round) % seats;
          const cell = captain(board, p, sea, stock[p], round);
          if (cell.kind) assert.ok(stock[p][cell.kind]-- > 0);
          const t = tilt(board, cell, p, sea);
          assert.equal(t.after.length + t.lost.length, board.length + 1);
          assert.equal(new Set(t.after.map((c) => [c.x, c.z].join())).size, t.after.length);
          board = t.after;
        }
      }
});
