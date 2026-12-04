import { randomBytes } from 'node:crypto';
import { isLegalRaise, resolveChallenge, rollHand } from '../../public/games/liars-lagoon-core.js';

const rooms = new Map();
const token = () => randomBytes(16).toString('hex');
const nowIso = () => new Date().toISOString();
const cleanName = (value) => String(value || '').replace(/[^\w .'-]/g, '').trim().slice(0, 24);

function createRoom(id) {
  return {
    id,
    game: 'liars-lagoon',
    phase: 'lobby',
    players: [],
    round: 0,
    starter: 0,
    turn: 0,
    hands: {},
    currentBid: null,
    lastBidderId: null,
    reveal: null,
    acknowledgements: [],
    rematchReady: [],
    history: [],
    updatedAt: nowIso(),
  };
}

function getRoom(id) {
  if (!rooms.has(id)) rooms.set(id, createRoom(id));
  return rooms.get(id);
}

function findPlayer(room, body) {
  const candidate = body.playerToken || body.resumeToken;
  return room.players.find((player) => player.token === candidate);
}

function beginRound(room, starter = room.starter) {
  room.round += 1;
  room.starter = starter;
  room.turn = starter;
  room.currentBid = null;
  room.lastBidderId = null;
  room.reveal = null;
  room.acknowledgements = [];
  room.hands = Object.fromEntries(room.players.map((player) => [player.id, rollHand(player.dice)]));
  room.phase = 'bidding';
  room.updatedAt = nowIso();
  room.history.push({ at: room.updatedAt, type: 'round', text: `Round ${room.round} began` });
}

function safePlayers(room) {
  return room.players.map(({ token: privateToken, ...player }, index) => ({
    ...player,
    active: room.phase === 'bidding' && room.turn === index,
    rematchReady: room.rematchReady.includes(player.id),
  }));
}

function roomView(room, player) {
  const revealHands = room.phase === 'reveal' || room.phase === 'finished'
    ? Object.fromEntries(room.players.map((item) => [item.id, room.hands[item.id] || []]))
    : null;
  return {
    id: room.id,
    game: room.game,
    phase: room.phase,
    round: room.round,
    players: safePlayers(room),
    you: player ? { id: player.id, name: player.name, dice: player.dice } : null,
    hand: player ? room.hands[player.id] || [] : [],
    currentBid: room.currentBid,
    lastBidderId: room.lastBidderId,
    activePlayerId: room.players[room.turn]?.id || null,
    reveal: room.reveal ? { ...room.reveal, hands: revealHands } : null,
    acknowledged: Boolean(player && room.acknowledgements.includes(player.id)),
    teammateAcknowledged: Boolean(player && room.acknowledgements.some((id) => id !== player.id)),
    rematchReady: [...room.rematchReady],
    recent: room.history.slice(-8),
    updatedAt: room.updatedAt,
  };
}

function receipt(player) {
  return { id: player.id, token: player.token, name: player.name, dice: player.dice };
}

export async function handleLiarsLagoon({ req, json, readJson, roomId, action }) {
  const room = getRoom(roomId);
  const body = req.method === 'POST' ? await readJson(req) : {};
  let player = findPlayer(room, body);

  if (req.method === 'POST' && action === 'join') {
    const name = cleanName(body.name) || `Bluffer ${room.players.length + 1}`;
    if (!player) {
      if (room.players.length >= 2) return json(409, { error: 'Liar’s Lagoon already has two captains' });
      if (room.players.some((item) => item.name.toLowerCase() === name.toLowerCase())) return json(409, { error: 'That name is already at the table' });
      player = { id: token().slice(0, 12), token: token(), name, dice: 3 };
      room.players.push(player);
      room.updatedAt = nowIso();
      room.history.push({ at: room.updatedAt, type: 'join', text: `${name} took a cup` });
    }
    return json(200, { player: receipt(player), room: roomView(room, player) });
  }

  if (!player) return json(403, { error: 'Join the lagoon first' });
  if (req.method === 'POST' && action === 'state') return json(200, { room: roomView(room, player) });

  if (req.method === 'POST' && action === 'start') {
    if (room.players.length !== 2) return json(409, { error: 'Two captains are required' });
    if (room.phase !== 'lobby') return json(409, { error: 'The match has already started' });
    room.players.forEach((item) => { item.dice = 3; });
    room.round = 0;
    room.rematchReady = [];
    beginRound(room, room.starter);
    return json(200, { room: roomView(room, player) });
  }

  if (req.method === 'POST' && action === 'bid') {
    if (room.phase !== 'bidding') return json(409, { error: 'The cups are not accepting bids' });
    if (room.players[room.turn]?.id !== player.id) return json(409, { error: 'Wait for your turn' });
    const next = { quantity: Number(body.quantity), face: Number(body.face) };
    if (!isLegalRaise(room.currentBid, next)) return json(400, { error: 'Raise the quantity or the face' });
    room.currentBid = next;
    room.lastBidderId = player.id;
    room.turn = (room.turn + 1) % room.players.length;
    room.updatedAt = nowIso();
    room.history.push({ at: room.updatedAt, type: 'bid', player: player.id, bid: next, text: `${player.name} claimed ${next.quantity} × ${next.face}` });
    return json(200, { room: roomView(room, player) });
  }

  if (req.method === 'POST' && action === 'call') {
    if (room.phase !== 'bidding' || !room.currentBid) return json(409, { error: 'There is no claim to challenge' });
    if (room.players[room.turn]?.id !== player.id) return json(409, { error: 'Only the active captain can call liar' });
    const bidder = room.players.find((item) => item.id === room.lastBidderId);
    const verdict = resolveChallenge(room.players.map((item) => room.hands[item.id]), room.currentBid);
    const loser = verdict.truthful ? player : bidder;
    loser.dice -= 1;
    room.reveal = {
      ...verdict,
      callerId: player.id,
      bidderId: bidder.id,
      loserId: loser.id,
      winnerId: room.players.find((item) => item.id !== loser.id)?.id,
    };
    room.phase = loser.dice <= 0 ? 'finished' : 'reveal';
    room.acknowledgements = [];
    room.updatedAt = nowIso();
    room.history.push({ at: room.updatedAt, type: 'reveal', text: `${player.name} called liar; ${verdict.actual} counted` });
    return json(200, { room: roomView(room, player) });
  }

  if (req.method === 'POST' && action === 'ack') {
    if (room.phase !== 'reveal') return json(409, { error: 'There is no reveal to acknowledge' });
    if (!room.acknowledgements.includes(player.id)) room.acknowledgements.push(player.id);
    if (room.acknowledgements.length === 2) {
      const loserIndex = room.players.findIndex((item) => item.id === room.reveal.loserId);
      beginRound(room, loserIndex);
    }
    room.updatedAt = nowIso();
    return json(200, { room: roomView(room, player) });
  }

  if (req.method === 'POST' && action === 'rematch') {
    if (room.phase !== 'finished') return json(409, { error: 'Finish this match before a rematch' });
    if (!room.rematchReady.includes(player.id)) room.rematchReady.push(player.id);
    if (room.rematchReady.length === 2) {
      room.starter = room.starter === 0 ? 1 : 0;
      room.players.forEach((item) => { item.dice = 3; });
      room.round = 0;
      room.rematchReady = [];
      beginRound(room, room.starter);
    }
    room.updatedAt = nowIso();
    return json(200, { room: roomView(room, player) });
  }

  return json(404, { error: 'Unknown Liar’s Lagoon route' });
}

export function resetLiarsLagoonForTests() {
  rooms.clear();
}
