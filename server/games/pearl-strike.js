import { randomUUID } from "node:crypto";
const rooms = new Map();
const base = (i) => 2 + i * 2;

function dive(r, now, fresh = false) {
  if (fresh) {
    r.match++;
    r.round = 0;
    r.pots = Array.from({ length: r.players.length + 1 }, (_, i) => base(i));
    for (const p of r.players) Object.assign(p, { score: 0, flare: true });
  }
  r.phase = "dive";
  r.round++;
  r.until = now + 45000;
  for (const p of r.players)
    Object.assign(p, { pick: null, ready: false, gain: 0 });
}

function reveal(r, now) {
  r.phase = r.round === 5 ? "finished" : "reveal";
  r.until = r.phase === "finished" ? null : now + 12000;
  r.pots = r.pots.map((pot, i) => {
    const group = r.players.filter((p) => p.pick?.reef === i);
    if (!group.length) return pot;
    const lit = group.filter((p) => p.pick.flare);
    for (const p of lit) p.flare = false;
    const winner =
      group.length === 1 ? group[0] : lit.length === 1 ? lit[0] : null;
    if (!winner) return Math.min(base(i) + 6, pot + 2);
    winner.gain = pot;
    winner.score += pot;
    return base(i);
  });
}

// Atomic after body parsing; timers settle on authenticated requests.
export function play(id, action, b, now = Date.now()) {
  const fail = (error, status = 409) => ({ status, error });
  if (!/^[a-f0-9]{32}$/.test(id) || !b || typeof b !== "object")
    return fail("Invalid room", 400);
  let r = rooms.get(id);
  if (r && r.expires <= now) {
    rooms.delete(id);
    r = null;
  }
  let me = r?.players.find((p) => p.token === b.token);
  if (action === "join" && !me && !b.token) {
    const name = typeof b.name === "string" && b.name.trim();
    if (!name || !/^[a-zA-Z0-9 _-]{1,18}$/.test(name))
      return fail("Use 1–18 letters, digits, spaces, _ or -");
    if (!r) {
      for (const [key, room] of rooms)
        if (room.expires <= now) rooms.delete(key);
      if (rooms.size >= 500) return fail("Rooms busy");
      r = { players: [], phase: "lobby", match: 0, round: 0, pots: [] };
      rooms.set(id, r);
    }
    if (r.phase !== "lobby" || r.players.length >= 6)
      return fail("Table closed");
    if (r.players.some((p) => p.name.toLowerCase() === name.toLowerCase()))
      return fail("Name in use");
    me = { name, token: randomUUID(), score: 0, flare: true };
    r.players.push(me);
  }
  if (!me) return fail("Session expired", 403);
  r.expires = now + 7200000;
  if (r.until && now >= r.until) {
    if (r.phase === "dive") reveal(r, now);
    else dive(r, now);
  }
  if (!["join", "state"].includes(action)) {
    if (b.match !== r.match || b.round !== r.round || b.phase !== r.phase)
      return fail("Table changed");
    if (
      action === "start" &&
      r.phase === "lobby" &&
      r.players[0] === me &&
      r.players.length >= 2
    ) {
      dive(r, now, true);
    } else if (action === "lock" && r.phase === "dive" && !me.pick) {
      if (
        !Number.isInteger(b.reef) ||
        b.reef < 0 ||
        b.reef >= r.pots.length ||
        typeof b.flare !== "boolean" ||
        (b.flare && !me.flare)
      )
        return fail("Illegal dive");
      me.pick = { reef: b.reef, flare: b.flare };
      if (r.players.every((p) => p.pick)) reveal(r, now);
    } else if (
      action === "ready" &&
      ["reveal", "finished"].includes(r.phase) &&
      !me.ready
    ) {
      me.ready = true;
      if (r.players.every((p) => p.ready)) dive(r, now, r.phase === "finished");
    } else return fail("Move unavailable");
  }
  return {
    status: 200,
    token: action === "join" ? me.token : undefined,
    match: r.match,
    round: r.round,
    phase: r.phase,
    pots: r.pots,
    seconds: r.until ? Math.ceil((r.until - now) / 1000) : null,
    you: r.players.indexOf(me),
    players: r.players.map(({ name, score, flare, pick, gain, ready }, i) => ({
      name,
      score,
      flare,
      gain,
      ready,
      pick: r.phase !== "dive" || r.players[i] === me ? pick : null,
    })),
  };
}
