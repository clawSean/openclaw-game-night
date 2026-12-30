import test from "node:test";
import assert from "node:assert/strict";
import { play } from "../server/games/pearl-strike.js";

function table(key, n = 3) {
  const id = key.repeat(32);
  const tokens = Array.from(
    { length: n },
    (_, i) => play(id, "join", { name: "P" + i }, 0).token,
  );
  const send = (i, act, data = {}, now = 1) =>
    play(id, act, { ...data, token: tokens[i] }, now);
  const start = { phase: "lobby", match: 0, round: 0 };
  assert.equal(send(1, "start", start).status, 409);
  assert.equal(send(0, "start", start).pots.length, n + 1);
  return { id, tokens, send };
}
const lock = { phase: "dive", match: 1, round: 1, reef: 2, flare: true };
test("private until reveal, isolated sessions, no overwrite or stale input", () => {
  const { send, id, tokens } = table("a");
  const other = table("b");
  assert.equal(play(other.id, "state", { token: tokens[0] }, 1).status, 403);
  assert.equal(play(id, "join", { name: "Late" }, 1).status, 409);
  const before = send(1, "state");
  assert.equal(send(0, "lock", { ...lock, reef: 99 }).status, 409);
  assert.equal(send(0, "lock", lock).status, 200);
  assert.deepEqual(send(1, "state"), before);
  for (const t of tokens) assert(!JSON.stringify(before).includes(t));
  assert.equal(send(0, "lock", { ...lock, reef: 0 }).status, 409);
  send(1, "lock", { ...lock, flare: false });
  const result = send(2, "lock", { ...lock, reef: 1, flare: false });
  assert.deepEqual(
    result.players.map((p) => p.score),
    [6, 0, 4],
  );
  for (const i of [0, 1, 2]) send(i, "ready", result);
  assert.equal(send(0, "lock", lock).status, 409);
  assert.equal(send(0, "lock", { ...lock, round: 2 }).status, 409);
  assert.equal(other.send(0, "state").round, 1);
});
test("cancelled flares spent equally, collision grows, deadline skips", () => {
  const { send } = table("c", 2);
  send(1, "lock", lock);
  const r = send(0, "lock", lock);
  assert.equal(r.pots[2], 8);
  assert(r.players.every((p) => !p.flare && !p.score));
  assert.equal(send(1, "state", {}, 12001).round, 2);
  assert.equal(
    send(1, "lock", { ...lock, round: 2, flare: false }, 57001).status,
    409,
  );
  assert.equal(send(1, "state", {}, 57001).phase, "reveal");
});
test("six seats, order-independent scoring and rematch generation", () => {
  const { send } = table("d", 6);
  for (let round = 1; round <= 5; round++) {
    let result;
    for (let i = 5; i >= 0; i--)
      result = send(i, "lock", { ...lock, round, reef: i, flare: false });
    assert.deepEqual(
      result.players.map((p) => p.score),
      [2, 4, 6, 8, 10, 12].map((x) => x * round),
    );
    for (let i = 0; i < 6; i++) send(i, "ready", result);
  }
  assert.equal(send(0, "state").match, 2);
  assert.equal(send(0, "lock", lock).status, 409);
});
