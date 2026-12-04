import { LAGOON_FACES, isLegalRaise, nextLegalBid } from './liars-lagoon-core.js';
import { captainClack } from '../runtime/characters.js';

const faceGlyph = { 1: '★', 2: '⚓', 3: '🐚', 4: '🦀', 5: '🐙', 6: '🦞' };

export function mountLiarsLagoon(ctx) {
  const { mount, shell, roomId, note, track, vibrate, beep } = ctx;
  shell('🎲', 'BLUFFING DUEL / 2 PLAYERS', 'Shake three hidden shell-dice. Raise the claim or call your rival a liar. Ones are wild; last captain with a die wins.', `<div class="room-strip">ROOM <strong id="lagoonRoom"></strong><button id="lagoonShare" class="text-button">Share ↗</button></div><div class="lagoon-stage" data-phase="lobby"><div class="lagoon-host" id="lagoonHost"></div><div><p class="eyebrow">CAPTAIN CLACK’S QUESTIONABLE CASINO</p><h3 id="lagoonHeadline">Two cups. One credible face.</h3></div></div><div class="scorebar"><span>ROUND <strong id="lagoonRound">—</strong></span><span>YOU <strong id="lagoonDice">—</strong></span><span>RIVAL <strong id="lagoonRivalDice">—</strong></span></div><div class="lagoon-table"><section class="lagoon-cup"><span>YOUR HIDDEN HAND</span><div id="lagoonHand" class="lagoon-hand" aria-label="Your hidden shell dice"></div></section><section class="lagoon-claim"><span>CURRENT CLAIM</span><strong id="lagoonClaim">No claim yet</strong><small id="lagoonBidder">First captain must open</small></section><div id="lagoonControls" class="lagoon-controls"><div class="lagoon-stepper"><button id="lagoonLess" aria-label="Lower claim quantity">−</button><strong id="lagoonQuantity">1</strong><button id="lagoonMore" aria-label="Raise claim quantity">+</button></div><div id="lagoonFaces" class="lagoon-faces"></div><button id="lagoonBid" class="primary-action">Make claim</button><button id="lagoonCall" class="lagoon-call">CALL LIAR!</button></div><div id="lagoonReveal" class="lagoon-reveal"></div></div><p class="game-status" id="lagoonStatus">Loading the lagoon…</p><div id="lagoonResult"></div><div id="lagoonJoin"><label for="lagoonName">Captain name</label><div class="join-row"><input id="lagoonName" maxlength="24" placeholder="Captain Side-Eye"><button id="lagoonJoinButton" class="primary-action">Take a cup</button></div></div>`);
  const $ = (selector) => mount.querySelector(selector);
  $('#lagoonRoom').textContent = roomId;
  let player;
  try { player = JSON.parse(localStorage.getItem(`liars-lagoon:${roomId}:player`) || 'null'); } catch { player = null; }
  let room = null;
  let quantity = 1;
  let face = 2;
  let alive = true;
  let busy = false;
  let poll = null;

  const api = async (action, body = {}) => {
    const response = await fetch(`/api/games/liars-lagoon/rooms/${encodeURIComponent(roomId)}/${action}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) { const error = new Error(data.error || 'The cup sank'); error.status = response.status; throw error; }
    return data;
  };
  const savePlayer = (next) => { player = next; if (next) localStorage.setItem(`liars-lagoon:${roomId}:player`, JSON.stringify(next)); else localStorage.removeItem(`liars-lagoon:${roomId}:player`); };
  const me = () => room?.players?.find((item) => item.id === room.you?.id);
  const rival = () => room?.players?.find((item) => item.id !== room.you?.id);
  const nameOf = (id) => room?.players?.find((item) => item.id === id)?.name || 'Captain';
  const die = (value, revealed = true) => `<span class="lagoon-die ${revealed ? '' : 'hidden-die'}" aria-label="${revealed ? `Die showing ${value === 1 ? 'wild' : value}` : 'Hidden die'}">${revealed ? faceGlyph[value] : '?'}</span>`;

  function syncDraft() {
    const suggested = nextLegalBid(room?.currentBid, face);
    if (!isLegalRaise(room?.currentBid, { quantity, face }) && suggested) ({ quantity, face } = suggested);
    $('#lagoonQuantity').textContent = quantity;
    $('#lagoonLess').disabled = quantity <= 1;
    $('#lagoonMore').disabled = quantity >= 6;
    $('#lagoonFaces').innerHTML = LAGOON_FACES.map((value) => `<button data-face="${value}" aria-pressed="${value === face}"><span>${faceGlyph[value]}</span>${value}</button>`).join('');
    $('#lagoonFaces').querySelectorAll('[data-face]').forEach((button) => { button.onclick = () => { face = Number(button.dataset.face); syncDraft(); }; });
    $('#lagoonBid').textContent = `Claim ${quantity} × ${faceGlyph[face]} ${face}`;
    $('#lagoonBid').disabled = !isLegalRaise(room?.currentBid, { quantity, face }) || room?.activePlayerId !== room?.you?.id || busy;
  }

  function renderReveal() {
    const target = $('#lagoonReveal');
    if (!room?.reveal) { target.replaceChildren(); return; }
    const bidder = nameOf(room.reveal.bidderId);
    const caller = nameOf(room.reveal.callerId);
    const loser = nameOf(room.reveal.loserId);
    const hands = room.reveal.hands || {};
    target.innerHTML = `<div class="lagoon-verdict ${room.reveal.truthful ? 'truthful' : 'liar'}"><span>${caller.toUpperCase()} CALLED LIAR</span><h3>${room.reveal.truthful ? `${bidder} told the truth.` : `${bidder} was bluffing.`}</h3><p>Claim: ${room.reveal.quantity} × ${faceGlyph[room.reveal.face]} ${room.reveal.face} · Actual wild count: <strong>${room.reveal.actual}</strong></p><div class="lagoon-reveal-hands">${room.players.map((item) => `<div><small>${item.name}</small><div>${(hands[item.id] || []).map((value) => die(value)).join('')}</div></div>`).join('')}</div><strong>${loser} loses a die.</strong></div>`;
  }

  function renderResult() {
    const target = $('#lagoonResult');
    if (room?.phase === 'lobby' && room.players.length === 2) {
      target.innerHTML = `<div class="result-card"><span>THE TABLE IS SET</span><h3>Trust no moustache.</h3><p>Ones count as wild. Raise the quantity or face; call liar on your turn.</p><button class="primary-action" id="lagoonStart">Shake the cups →</button></div>`;
      $('#lagoonStart').onclick = () => act('start');
      return;
    }
    if (room?.phase === 'reveal') {
      const done = room.acknowledged;
      target.innerHTML = `<button class="primary-action" id="lagoonAck" ${done ? 'disabled' : ''}>${done ? 'Seen · waiting on rival' : 'I saw that accusation →'}</button>`;
      $('#lagoonAck').onclick = () => act('ack');
      return;
    }
    if (room?.phase === 'finished') {
      const won = room.reveal?.winnerId === room.you?.id;
      const ready = room.rematchReady.includes(room.you?.id);
      target.innerHTML = `<div class="result-card lagoon-ending"><span>${won ? 'MASTER BLUFFER' : 'CUP EMPTY'}</span><h3>${won ? 'Your moustache remains credible.' : 'The lagoon smelled fear.'}</h3><p>${nameOf(room.reveal.winnerId)} wins after ${room.round} rounds.</p><button class="primary-action" id="lagoonRematch" ${ready ? 'disabled' : ''}>${ready ? 'Ready · waiting on rival' : 'Accuse them again'}</button></div>`;
      $('#lagoonRematch').onclick = () => act('rematch');
      return;
    }
    target.replaceChildren();
  }

  function render() {
    if (!room || !alive) return;
    $('.lagoon-stage').dataset.phase = room.phase;
    $('#lagoonJoin').classList.toggle('hidden', Boolean(player));
    $('#lagoonHost').innerHTML = captainClack(room.phase === 'finished' ? room.reveal?.winnerId === room.you?.id ? 'victory' : 'panic' : room.phase === 'reveal' ? 'panic' : 'idle');
    $('#lagoonHeadline').textContent = room.phase === 'reveal' ? 'THE CUPS ARE OPEN.' : room.phase === 'finished' ? 'The table remembers.' : room.phase === 'bidding' ? 'Every claim is a message.' : 'Two cups. One credible face.';
    $('#lagoonRound').textContent = room.round || '—';
    $('#lagoonDice').textContent = me() ? `${me().dice} dice` : '—';
    $('#lagoonRivalDice').textContent = rival() ? `${rival().dice} dice` : '—';
    $('#lagoonHand').innerHTML = room.hand?.length ? room.hand.map((value) => die(value)).join('') : Array.from({ length: me()?.dice || 3 }, () => die(0, false)).join('');
    $('#lagoonClaim').textContent = room.currentBid ? `${room.currentBid.quantity} × ${faceGlyph[room.currentBid.face]} ${room.currentBid.face}` : 'No claim yet';
    $('#lagoonBidder').textContent = room.currentBid ? `${nameOf(room.lastBidderId)} put their cup on it` : 'First captain must open';
    const myTurn = room.activePlayerId === room.you?.id;
    $('#lagoonControls').classList.toggle('hidden', room.phase !== 'bidding');
    $('#lagoonCall').disabled = !myTurn || !room.currentBid || busy;
    $('#lagoonStatus').textContent = room.phase === 'lobby' ? (room.players.length === 2 ? 'Both captains present. Start the match.' : 'Share the room with one rival.') : room.phase === 'bidding' ? (myTurn ? 'YOUR TURN · raise the claim or call liar.' : `${nameOf(room.activePlayerId)} is inspecting their cup.`) : room.phase === 'reveal' ? `${nameOf(room.reveal.loserId)} lost a die. Both captains must acknowledge.` : `${nameOf(room.reveal.winnerId)} owns the lagoon.`;
    renderReveal(); renderResult(); syncDraft();
  }

  async function act(action, body = {}) {
    if (busy) return;
    busy = true;
    try {
      room = (await api(action, { ...body, playerToken: player.token })).room;
      track('lagoon_action', { action, round: room.round });
      if (action === 'call') { vibrate('heavy'); beep(room.reveal.truthful ? 220 : 650, .16); }
      else { vibrate('light'); beep(330, .06); }
      render();
    } catch (error) { note(error.message); }
    finally { busy = false; render(); }
  }

  async function refresh() {
    if (!player?.token) return;
    try { room = (await api('state', { playerToken: player.token })).room; render(); }
    catch (error) { if (error.status === 403) { savePlayer(null); room = { phase: 'lobby', players: [], round: 0, rematchReady: [] }; render(); } else note(error.message); }
  }

  $('#lagoonLess').onclick = () => { quantity = Math.max(1, quantity - 1); syncDraft(); };
  $('#lagoonMore').onclick = () => { quantity = Math.min(6, quantity + 1); syncDraft(); };
  $('#lagoonBid').onclick = () => act('bid', { quantity, face });
  $('#lagoonCall').onclick = () => act('call');
  $('#lagoonJoinButton').onclick = async () => {
    if (busy) return;
    busy = true;
    try { const result = await api('join', { name: $('#lagoonName').value || player?.name || 'Captain', resumeToken: player?.token }); savePlayer(result.player); room = result.room; render(); }
    catch (error) { note(error.message); }
    finally { busy = false; }
  };
  $('#lagoonName').onkeydown = (event) => { if (event.key === 'Enter') $('#lagoonJoinButton').click(); };
  $('#lagoonShare').onclick = async () => { const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(roomId)}&game=liars-lagoon`; if (navigator.share) { try { await navigator.share({ title: 'Liar’s Lagoon', text: 'I can smell your bluff.', url }); } catch {} } else { await navigator.clipboard.writeText(url); note('Duel link copied'); } };

  if (player?.token) refresh(); else { room = { phase: 'lobby', players: [], round: 0, hand: [], rematchReady: [] }; render(); }
  const schedule = () => { if (!alive) return; poll = setTimeout(async () => { await refresh(); schedule(); }, room?.phase === 'bidding' ? 650 : 1100); };
  schedule();
  return () => { alive = false; clearTimeout(poll); };
}
