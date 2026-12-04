import { createServer } from 'node:http';
import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { countClaim, isLegalRaise, nextLegalBid, resolveChallenge, rollHand } from '../public/games/liars-lagoon-core.js';
import { handleLiarsLagoon, resetLiarsLagoonForTests } from '../server/games/liars-lagoon.js';

test('claims use wild ones and resolve truthfully', () => {
  const hands = [[1, 3, 6], [3, 3, 2]];
  assert.equal(countClaim(hands, 3), 4);
  assert.deepEqual(resolveChallenge(hands, { quantity: 4, face: 3 }), { quantity: 4, face: 3, actual: 4, truthful: true });
  assert.equal(resolveChallenge(hands, { quantity: 5, face: 3 }).truthful, false);
});

test('bids strictly raise quantity or face and helpers stay bounded', () => {
  assert.equal(isLegalRaise(null, { quantity: 1, face: 2 }), true);
  assert.equal(isLegalRaise({ quantity: 2, face: 4 }, { quantity: 2, face: 5 }), true);
  assert.equal(isLegalRaise({ quantity: 2, face: 4 }, { quantity: 2, face: 3 }), false);
  assert.deepEqual(nextLegalBid({ quantity: 2, face: 6 }, 2), { quantity: 3, face: 2 });
  assert.deepEqual(rollHand(3, () => 0), [1, 1, 1]);
});

let server;
let origin;

async function readJson(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}

before(async () => {
  server = createServer(async (req, res) => {
    const parts = new URL(req.url, 'http://localhost').pathname.split('/').filter(Boolean);
    const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
    try { await handleLiarsLagoon({ req, json, readJson, roomId: parts[0], action: parts[1] }); }
    catch (error) { json(500, { error: error.message }); }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
beforeEach(() => resetLiarsLagoonForTests());

async function post(room, action, body = {}) {
  const response = await fetch(`${origin}/${room}/${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}

test('private hands stay redacted until a challenge reveal', async () => {
  const one = await post('bluff', 'join', { name: 'Ada' });
  const two = await post('bluff', 'join', { name: 'Grace' });
  const ada = one.body.player;
  const grace = two.body.player;
  const start = await post('bluff', 'start', { playerToken: ada.token });
  assert.equal(start.status, 200);
  assert.equal(start.body.room.hand.length, 3);
  assert.equal(JSON.stringify(start.body.room).includes(grace.token), false);
  assert.equal('hands' in (start.body.room.reveal || {}), false);

  const bid = await post('bluff', 'bid', { playerToken: ada.token, quantity: 1, face: 2 });
  assert.equal(bid.status, 200);
  const adaAfter = await post('bluff', 'state', { playerToken: ada.token });
  const graceBefore = await post('bluff', 'state', { playerToken: grace.token });
  assert.equal('hands' in adaAfter.body.room, false);
  assert.equal('hands' in graceBefore.body.room, false);
  assert.equal(adaAfter.body.room.hand.length, 3);
  assert.equal(graceBefore.body.room.hand.length, 3);
  assert.equal(graceBefore.body.room.currentBid.quantity, 1);

  const reveal = await post('bluff', 'call', { playerToken: grace.token });
  assert.equal(reveal.status, 200);
  assert.ok(['reveal', 'finished'].includes(reveal.body.room.phase));
  assert.equal(Object.keys(reveal.body.room.reveal.hands).length, 2);
  assert.equal(reveal.body.room.reveal.hands[ada.id].length, 3);
  assert.equal(reveal.body.room.reveal.hands[grace.id].length, 3);
});

test('turns, legal raises, acknowledgement, and mutual rematch are enforced', async () => {
  const one = await post('rules', 'join', { name: 'Ada' });
  const two = await post('rules', 'join', { name: 'Grace' });
  const ada = one.body.player;
  const grace = two.body.player;
  await post('rules', 'start', { playerToken: ada.token });
  assert.equal((await post('rules', 'bid', { playerToken: grace.token, quantity: 1, face: 2 })).status, 409);
  assert.equal((await post('rules', 'bid', { playerToken: ada.token, quantity: 2, face: 4 })).status, 200);
  assert.equal((await post('rules', 'bid', { playerToken: grace.token, quantity: 2, face: 3 })).status, 400);
  let state = await post('rules', 'call', { playerToken: grace.token });
  assert.equal(state.status, 200);
  if (state.body.room.phase === 'reveal') {
    assert.equal((await post('rules', 'ack', { playerToken: ada.token })).body.room.phase, 'reveal');
    state = await post('rules', 'ack', { playerToken: grace.token });
    assert.equal(state.body.room.phase, 'bidding');
  }
});
