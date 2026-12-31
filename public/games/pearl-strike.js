const reefs = [
  "🐚 Shell",
  "🪼 Glow",
  "🪸 Coral",
  "🐡 Puff",
  "🦀 Crab",
  "🐙 Ink",
  "🐋 Whale",
];
export function mountStrike(slot, note, id) {
  const key = "strike:" + id;
  let token = localStorage.getItem(key),
    active = true,
    timer,
    current,
    state,
    stamp,
    choice,
    lit = false;
  slot.innerHTML = `<section class="strike">
 <style>
@media(max-width:480px){
.strike .psRow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px;padding:8px 0}
.strike .psRow span:nth-child(2){grid-row:2;font-size:14px;color:#c8e6ef}
.strike .psRow span:empty{display:none}
.strike .psRow b{grid-row:1/3;grid-column:2}
}
</style><small>🪸 PEARL STRIKE　/　2–6 ONLINE</small>
 <h2 id="psTitle">Beat the crowd</h2>
 <p id="psMsg" role="status"></p>
 <div id="psBoard"></div>
 <details><summary>How to steal a reef</summary>
 Most pearls after five dives wins. Ties share victory. Dive alone to collect the pot. A crowd scores zero and grows the pot by 2 (up to +6). The only flare in a crowd steals it all. Two or more cancel. Your one flare burns even solo. Claimed pots reset. Miss 45 seconds and skip that dive. Reveals last 12 seconds or until all ready.</details>
 <a id="freshStrike" href="?game=pearl-strike">Open a fresh table ↗</a></section>`;
  const $ = (s) => slot.querySelector(s),
    board = $("#psBoard"),
    msg = $("#psMsg");
  function join() {
    board.innerHTML = `<p>Five secret dives. Pick a reef nobody else wants, or steal it with your one flare.</p>
   <form><input aria-label="Diver name" placeholder="Diver name" maxlength="18" required><button>Join table</button></form>
   <p>First diver hosts. Join before sharing the link. Reload here to reconnect.</p>`;
    $("form").onsubmit = (e) => {
      e.preventDefault();
      request("join", { name: $("input").value });
    };
  }
  function render() {
    const { players, you, phase, match, round, pots } = state,
      me = players[you];
    const lobby = phase === "lobby",
      dive = phase === "dive",
      done = phase === "finished";
    const fresh=$("#freshStrike");
    if(done) {
      fresh.textContent="Crew left? Open a fresh table ↗";
      board.after(fresh);
    } else if(fresh.previousElementSibling===board){
      fresh.textContent="Open a fresh table ↗";
      $("details").after(fresh);
    }
    const top = Math.max(...players.map((p) => p.score));
    $("#psTitle").textContent = lobby
      ? "Invite your crew"
      : done
        ? "🏆 " +
          players
            .filter((p) => p.score === top)
            .map((p) => p.name)
            .join(" + ")
        : "Match " + match + " · Dive " + round + "/5";
    const list = players
      .map(
        (
          p,
          i,
        ) => `<div class="psRow"><span>${p.name}${i === you ? " (you)" : ""} ${p.ready ? "✓" : ""}</span>
   <span>${lobby ? (i ? "Crew" : "Host") : dive ? "" : p.pick ? reefs[p.pick.reef] + (p.pick.flare ? " 🔥" : "") + " · Dive +" + p.gain : "Missed"}</span>
   <b>${lobby ? "" : "Total " + p.score}</b></div>`,
      )
      .join("");
    board.innerHTML =
      (lobby
        ? `<button id="invite">Copy invite link</button><input aria-label="Invite link" readonly value="${location.origin}/?game=pearl-strike&room=${id}">
   ${you ? "Waiting for host" : players.length > 1 ? '<button data-act="start">Start with ' + players.length + "</button>" : "Waiting for another diver…"}`
        : dive
          ? me.pick
            ? `<h3>Locked · ${reefs[me.pick.reef]} ${me.pick.flare ? "🔥" : ""}</h3>Waiting for the crew…`
            : `<p>Pick secretly. Dive alone to score; crowds need one flare.</p><div class="psGrid">${pots.map((v, i) => `<button data-reef="${i}" aria-pressed="${choice === i}">${reefs[i]}<strong>${v} ◉</strong></button>`).join("")}</div>
    ${me.flare ? `<button id="flare" aria-pressed="${lit}">🔥 ${lit ? "Armed · tap to disarm" : "Use flare · steal a crowd"}</button>` : "Flare spent"}
    <button data-act="lock" ${choice == null ? "disabled" : ""}>Lock ${choice == null ? "dive" : reefs[choice] + (lit ? " + flare" : "")}</button>`
          : `<p>${done ? "Final pearls · all must agree to replay" : "Dive revealed · equal flares cancel"}</p>${me.ready ? "Ready ✓" : `<button data-act="ready">${done ? "Rematch" : "Next dive"}</button>`}`) +
      list;
  }
  board.onclick = async (e) => {
    const btn = e.target.closest("button");
    if (!btn || !state) return;
    if (btn.id === "invite") {
      try {
        await navigator.clipboard.writeText($("input").value);
        note("Invite copied");
      } catch {
        $("input").select();
        note("Copy the selected link");
      }
    } else if (btn.dataset.reef) {
      choice = Number(btn.dataset.reef);
      render();
      $('#flare, [data-act="lock"]').focus({ preventScroll: true });
    } else if (btn.id === "flare") {
      lit = !lit;
      render();
      $("#flare").focus({ preventScroll: true });
    } else if (btn.dataset.act)
      request(btn.dataset.act, { reef: choice, flare: lit });
  };
  async function request(action, extra = {}) {
    const job = { action };
    if (current && current.action !== "state") return;
    current = job;
    clearTimeout(timer);
    const { match, round, phase } = state || {};
    try {
      const res = await fetch(
        "/api/games/pearl-strike/rooms/" + id + "/" + action,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, match, round, phase, ...extra }),
          signal: AbortSignal.timeout(7000),
        },
      );
      const data = await res.json();
      if (!active || current !== job) return;
      if (!res.ok) {
        if (res.status === 403) {
          localStorage.removeItem(key);
          token = null;
          state = null;
          stamp = null;
          join();
        }
        msg.textContent = data.error;
        return;
      }
      if (data.token) {
        token = data.token;
        localStorage.setItem(key, token);
      }
      if (
        match !== data.match ||
        round !== data.round ||
        phase !== data.phase
      ) {
        choice = null;
        lit = false;
      }
      const { seconds, token: receipt, ...next } = data;
      state = next;
      msg.textContent = seconds
        ? seconds + "s · " + (next.phase === "dive" ? "secret dive" : "reveal")
        : "";
      const sig = JSON.stringify(next);
      if (sig !== stamp) {
        render();
        stamp = sig;
      }
    } catch {
      if (active && current === job)
        msg.textContent = token
          ? "Reconnecting…"
          : "Could not join. Try again.";
    } finally {
      if (current === job) {
        current = null;
        if (active && token) timer = setTimeout(() => request("state"), 850);
      }
    }
  }
  if (token) request("state");
  else join();
  return () => {
    active = false;
    clearTimeout(timer);
  };
}
