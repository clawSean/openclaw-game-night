import test from "node:test";
import assert from "node:assert/strict";
import {
  markets,
  orders,
  start,
  cut,
  pick,
  bank,
  lots,
  settle,
  splitter,
  play,
  result,
} from "../public/games/cut-the-catch.js";
test("public trays: every legal division conserves all tokens", () => {
  for (const [market, trays] of markets.entries()) {
    assert.equal(trays.length, 6);
    for (const [round, tray] of trays.entries()) {
      assert.equal(new Set(orders[round]).size, 3);
      assert.equal(tray.length, 6);
      const state = { ...start(market), round };
      for (let i = 1; i <= 62; i++) {
        const split = lots(state, i);
        assert.ok(split.every((x) => x.length));
        assert.deepEqual(split.flat().sort(), [...tray].sort());
      }
      for (const mask of [0, 63, -1, 1.2])
        assert.throws(() => lots(state, mask));
    }
  }
});
test("order precedes pairs, no double payment, singles persist", () => {
  const p = bank({ score: 9, hold: [1, 3] }, [1, 2, 4, 4], orders[0]);
  assert.deepEqual(p, {
    score: 32,
    hold: [1],
    contracts: 1,
    pairs: 1,
    gain: 23,
  });
  assert.equal(bank(p, [2, 3, 1, 2, 3], orders[0]).score, 62);
});
test("contract-aware vs face-only, both seats at every pier", () => {
  let wins = 0,
    margin = 0;
  for (let i = 0; i < markets.length; i++)
    for (const mirror of [false, true]) {
      let s = start(i, mirror);
      while (s.round < 6) {
        const k = splitter(s);
        const mask = cut(s, k ? "face" : "aware");
        const choice = pick(s, mask, k ? "aware" : "face");
        s = settle(s, choice);
      }
      console.log(
        i,
        mirror,
        s.players.map((p) => p.score),
      );
      if (result(s) === "You win") wins++;
      margin += s.players[0].score - s.players[1].score;
      assert.throws(() => settle(s, 7));
    }
  assert.ok(wins >= 5 && margin > 0);
});
test("mirrored opener, shared tie with no leftover tiebreak", () => {
  let s = start(0, true);
  for (const m of ["A", 11, "A", 5, "A", 21])
    s = play(s, m === "A" ? cut(s) : m);
  assert.equal(result(s), "Shared win");
  assert.deepEqual(
    s.players.map((p) => p.score),
    [42, 42],
  );
});
