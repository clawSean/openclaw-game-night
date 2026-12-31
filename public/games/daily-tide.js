import { PEGS } from './tidal-salvage.js';

export function course(id, today = new Date().toISOString().slice(0,10)) {
  const stamp = id.slice(11);
  const iso = stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6);
  const date = /^20\d{6}$/.test(stamp) && Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().startsWith(iso) ? iso : today;
  let seed = Date.parse(date) / 86400000;
  function pick(n) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  }
  const bag = [0,1,2,3,4];
  const bays = Array.from({length:5}, () => bag.splice(pick(bag.length),1)[0]);
  const stars = bays.map(bay => {
    const near = PEGS.flatMap(([x],i) => Math.abs(x - (bay*64+32)) < 85 ? [i] : []);
    return near[pick(near.length)];
  });
  return { ...chart(pick), date, bays, stars, key:'daily-tide-'+date.replaceAll('-','') };
}

export function challenge(run, score, results) {
  return 'Daily Tide · '+run.date+' · '+score+' pts\n'+results.join('')+
    '\nCan you beat my rescue route? https://t.me/crustaSean_bot/clawfour?startapp='+run.key;
}

// Legacy bays/stars above keep archived course metadata stable. Rescue
// records use their own namespace; only the dated link is shared.
const START = 30, PORT = 5;
const nearby = Array.from({length:36}, (_,i) =>
  [i-6,i+1,i+6,i-1,i].filter(j => j>=0 && j<36 && Math.abs(i%6-j%6)<=1));
const tide = turn => turn%4 < 2 ? 'H' : 'L';
const count = mask => (mask&1) + ((mask>>1)&1) + ((mask>>2)&1);
export const initial = {at:START,turn:0,mask:0,status:'playing',score:0};

function open(cell, turn) {
  return cell !== '#' && (cell !== 'H' && cell !== 'L' || cell === tide(turn));
}

export function sail(run, state, to) {
  if (state.status !== 'playing' || !nearby[state.at].includes(to) ||
      (to !== state.at && !open(run.cells[to],state.turn))) return state;
  const mask = state.mask | run.items[to];
  const turn = state.turn+1;
  const win = to === PORT && (mask&7)===7;
  return {at:to,turn,mask,status:win?'won':turn===run.fuel?'lost':'playing',
    score:win ? 500+300*count(mask>>3)+10*(run.fuel-turn) : 0};
}

// The earliest arrival at (tile, tide phase, cargo) dominates later
// arrivals. Stop at port on rescue, even if a star remains offshore.
export function solve(run, target=63, ignoreTide=false) {
  const size = 36*4*64;
  const parent = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  queue[0]=START;
  parent[START]=START;
  let tail=1;
  for(let head=0;head<tail;head++){
    const id=queue[head], at=id%36, phase=Math.floor(id/36)%4, mask=Math.floor(id/144);
    if(at===PORT && (mask&7)===7){
      if((mask&target)!==target) continue;
      const path=[];
      for(let k=id;k!==START;k=parent[k]) path.push(k%36);
      return path.reverse();
    }
    for(const next of nearby[at]){
      if(next!==at && (run.cells[next]==='#' || (!ignoreTide && !open(run.cells[next],phase)))) continue;
      const key=next+36*((phase+1)%4)+144*(mask|run.items[next]);
      if(parent[key]!==-1) continue;
      queue[tail++]=key;
      parent[key]=id;
    }
  }
  return null;
}

function chart(pick) {
  let fallback;
  for(let attempt=0;attempt<48;attempt++){
    const bag=Array.from({length:36},(_,i)=>i).filter(i=>i!==START && i!==PORT);
    const take=()=>bag.splice(pick(bag.length),1)[0];
    const cells=Array(36).fill('.');
    const items=Array(36).fill(0);
    cells[PORT]='P';
    for(let bit=0;bit<6;bit++){
      const i=take();
      cells[i]=bit<3?'R':'S';
      items[i]=1<<bit;
    }
    for(const tile of (attempt===47 && !fallback ? "" : "#####HHHHLLLL")) cells[take()]=tile;
    const run={cells,items};
    const perfect=solve(run);
    if(!perfect || ![24,31].some(i=>open(cells[i],0))) continue;
    run.par=perfect.length;
    run.fuel=run.par+2;
    fallback=run;
    if(run.par>=17 && run.par<=26 && solve(run,7).length<=run.par-4 &&
       solve(run,63,true).length<run.par) return run;
  }
  // Pathological seed: prefer a solvable layout to unbounded generation.
  return fallback;
}

const icons={
  boat:'<path fill="#ff745b" d="M5 28h40l-9 11H15z"/><path fill="#fff6df" d="M23 5v21H7zm4 5 13 16H27z"/><path d="M8 42q7-4 15 0t18 0" stroke="#88fff1" fill="none" stroke-width="3"/>',
  R:'<circle cx="25" cy="25" r="14" stroke="#fffbea" stroke-width="10" fill="#0a3446"/><circle cx="25" cy="25" r="14" stroke="#ff5338" stroke-width="11" fill="none" stroke-dasharray="11 11"/>',
  P:'<path fill="#ffda7a" opacity=".55" d="M24 15 2 7v17zm2 0L48 7v17z"/><path fill="#fff8d9" d="M15 43h20l-4-30H19z"/><path fill="#eb5847" d="m14 13 11-9 11 9zm3 13h16l1 7H16z"/><path fill="#ffba32" d="M21 15h8v7h-8z"/><path fill="#17384d" d="M21 43v-7h8v7z"/>',
  S:'<path fill="#ffca48" stroke="#fff2a2" stroke-width="2" d="m25 6 6 12 13 2-10 10 2 13-11-6-12 6 3-13L6 20l13-2z"/>',
  '#':'<path fill="#0a2334" d="m2 37 14-26 9 10 10-6 13 22z"/><path fill="#72919e" d="m2 37 14-26 1 12zm20-5 13-17-2 11z"/><path stroke="#86b3bc" fill="none" d="M5 40q9-4 19 0t20 0"/>',
  '.':'<path fill="none" stroke="#95f9ef" opacity=".28" stroke-width="2" d="M11 27q6-5 13 0t13 0"/>'
};
const svg=key=>'<svg aria-hidden="true" viewBox="0 0 50 50">'+icons[key]+'</svg>';
const names={R:'crew',S:'star',P:'lighthouse','#':'reef','.':'sea',H:'high gate',L:'low gate',boat:'boat'};
const css=`
.dt{max-width:440px;margin:auto;display:grid;gap:8px;color:#e6fffc;font:600 14px/1.35 system-ui}
.dt header,.dt nav,.dt .forecast,.dt .stats{display:flex;align-items:center;justify-content:space-between;gap:5px}
.dt header{color:#9bc4cc;font-size:12px}
.dt .stats{font-size:16px;font-variant-numeric:tabular-nums}
.dt .stats b,.dt header b{color:#ffd567}
.dt svg{width:100%;display:block;filter:drop-shadow(0 3px 2px #00182680)}
.dt .stats svg,.dt .note svg{width:1.45em;display:inline;vertical-align:middle}
.dt .forecast{background:#071e2c;padding:4px;border-radius:9px}
.dt .forecast span{flex:1;text-align:center;border-radius:6px;padding:4px 1px;color:#9adcfb}
.dt .forecast .L{color:#e6bcff}
.dt .forecast span:first-child{background:#104565;outline:2px solid currentColor;flex:1.65}
.dt .map{position:relative;display:grid;grid-template-columns:repeat(6,1fr);gap:3px;aspect-ratio:1;background:radial-gradient(ellipse at top left,#269ba6,#0d5370 56%,#112f5b);border-radius:12px}
.dt button{touch-action:manipulation;cursor:pointer;color:inherit;border:1px solid #467986;padding:0;background:#123849;font:inherit;border-radius:9px}
.dt .map .wake{position:absolute;inset:0;pointer-events:none;height:100%}
.dt .map small{position:absolute;right:0;top:0;color:white;background:#183648;padding:0 2px;border-radius:4px}
.dt .map button{position:relative;min-width:0;background:#0414202b;border-color:#adf8ff38;display:grid;place-items:center}
.dt .map button.go{background:#25ebbd3b;border:2px solid #86ffe1;box-shadow:inset 0 0 13px #53ffe042}
.dt .map button.here{background:#092942;box-shadow:0 0 13px #fff3a399;border:2px solid #fff3a3}
.dt .map button svg{position:absolute;width:84%}
.dt .map button.visited:before{content:"";border-radius:50%;width:13%;aspect-ratio:1;background:#90ffea}
.dt .map strong{font-size:17px;color:#b5ecff;background:#0e4568;border:1px solid;border-radius:6px;padding:1px 6px}
.dt .map strong.L{background:#513569;color:#f6ccff}
.dt .map .shut{background:repeating-linear-gradient(135deg,#111d34,#111d34 6px,#223348 6px,#223348 10px)}
.dt .shut strong{text-decoration:line-through;opacity:.72}
.dt nav button{min-height:44px;flex:1}
.dt nav button:first-child{background:#7ff8d8;color:#063344;font-weight:800}
.dt nav button:disabled{opacity:.48}
.dt .note{min-height:2.8em;color:#cce7eb;font-size:13px}
.dt .end{color:#ffdb78;font-size:16px}
.dt details{font-weight:500;color:#a9cdd6;font-size:13px}
.dt summary{cursor:pointer}
.dt textarea{box-sizing:border-box;width:100%;field-sizing:content;overflow-wrap:anywhere;
  font:14px/1.4 system-ui;padding:8px;color:#e2faff;background:#0b293b;border:1px solid #8ddcff;border-radius:8px}
.dt [hidden]{display:none}
.dt button:focus-visible{outline:3px solid white;z-index:1}
@media(max-height:625px){
.shell:has(.dt) .appbar{padding:0 0 4px;margin-bottom:5px}
.shell:has(.dt) .appbar .eyebrow{display:none}
.dt .note{font-size:12px}
}
@media(max-height:720px){.dt{gap:4px}.dt .stats{font-size:14px}.dt .forecast span{padding:1px}}
@media(orientation:landscape) and (max-height:560px) and (min-width:620px){
.dt{max-width:740px;grid-template-columns:min(44vw,74dvh) 1fr;align-content:start;column-gap:12px}
.dt .map{grid-column:1;grid-row:1/9}.dt>*:not(.map){grid-column:2}
}
`;

export function saveRescue(key, score, best, record, track, game) {
  let previousBest = 0, personal = false, unsaved = false;
  try { previousBest = best(key) || 0; personal = score > 0 && record(key, score); }
  catch { unsaved = true; }
  try { track('round_end', {game, score, personalBest: personal}); } catch {}
  return {previousBest, personal, unsaved};
}

// Record comparisons use the previous saved score, before record() updates it.
export function rescueResult(run, state, previousBest = 0, unsaved = false) {
  const stars = count(state.mask >> 3);
  const perfect = state.status === 'won' && stars === 3 && state.turn === run.par;
  const recordLabel = unsaved ? 'Record not saved' : state.score > previousBest ? 'New best' :
    state.score > 0 && state.score === previousBest ? 'Best matched' : '';
  return (perfect ? 'Perfect rescue!' : 'Crew safe!') + ' ' + state.score +
    ' pts' + (recordLabel ? ' · ' + recordLabel : '') +
    ' · ' + stars + '/3 stars · ' + state.turn + ' turns';
}

export function mountDaily({id,mount,best,record,track,vibrate,beep}) {
  const run=course(id), key=run.key+'-rescue';
  mount.innerHTML=`<style>${css}</style><section class="dt" aria-label="Daily Tide rescue">
    <header>${run.date} UTC <b></b></header>
    <div class="stats"></div><div class="forecast" aria-label="Next four tides"></div>
    <div class="map"><svg class="wake" viewBox="0 0 600 600" aria-hidden="true"><polyline fill="none" stroke="#99ffed" stroke-opacity=".75" stroke-width="5" stroke-dasharray="8 7" /></svg>${run.cells.map((_,i)=>'<button data-tile="'+i+'"></button>').join('')}</div>
    <div class="note" role="status"></div>
    <nav><button>Wait −1</button><button>Undo</button><button>Restart</button></nav>
    <textarea rows="7" hidden readonly aria-label="Copy challenge"></textarea>
    <details><summary>How to rescue · scoring</summary>
    Sail one square up, down, left or right. Mint outlines show moves. Each move or wait burns 1 fuel.
    Enter H only at high tide and L only at low. You can stay or leave when a gate closes. Rocks block passage.
    Collect all three life rings, then reach the lighthouse before fuel runs out. Landing on your last fuel counts.
    Rescue 500 · each star +300 · each spare fuel +10. All-star par: ${run.par} turns, the shortest full-rescue route. Aim for all stars, then fewer turns. Equal scores tie; there is no speed tiebreak. Undo is free until the round ends.</details>
  </section>`;
  const el=s=>mount.querySelector(s);
  const tiles=[...mount.querySelectorAll('[data-tile]')];
  const [action,undo,restart]=mount.querySelectorAll('nav button');
  const note=el('.note'), copy=el('textarea');
  let history=[initial], personal=false, previousBest=0, unsaved=false;
  const current=()=>history.at(-1);

  function render(message=''){
    const s=current(), left=run.fuel-s.turn, crew=count(s.mask), stars=count(s.mask>>3);
    const done=s.status!=='playing', won=s.status==='won';
    let savedBest=0; try { savedBest=best(key)||0; } catch {}
    el('header b').textContent='Best '+(savedBest||'—')+' · All-star par '+run.par;
    el('.stats').innerHTML=`<span>Fuel <b>${left}</b></span><span>${svg('R')} Crew ${crew}/3</span><span>${svg('S')} ${stars}/3</span>`;
    el('.forecast').innerHTML=Array.from({length:4},(_,i)=>{
      const t=tide(s.turn+i);
      return `<span class="${t}">${i?'':'Now · '}${t==='H'?'High':'Low'}</span>`;
    }).join('');
    el('.wake polyline').setAttribute('points',history.map(({at})=>
      (50+100*(at%6))+','+(50+100*Math.floor(at/6))).join(' '));
    tiles.forEach((button,i)=>{
      const here=i===s.at, cell=here?'boat':s.mask&run.items[i]?'.':run.cells[i];
      const shut=(cell==='H'||cell==='L') && !open(cell,s.turn);
      const go=!done && !here && sail(run,s,i)!==s;
      button.className=here?'here':shut?'shut':(go?'go ':'')+(cell==='.'&&history.some(h=>h.at===i)?'visited':'');
      button.innerHTML=icons[cell]?svg(cell):`<strong class="${cell}">${cell}</strong>`;
      if(here && ['H','L','P'].includes(run.cells[i])){
        button.innerHTML+='<small>'+run.cells[i]+'</small>';
      }
      button.setAttribute('aria-label',String.fromCharCode(65+i%6)+(1+Math.floor(i/6))+' '+names[cell]+(shut?' closed':go?' reachable':''));
      button.disabled=done;
    });
    note.className='note'+(done?' end':'');
    if(won) note.textContent=rescueResult(run,s,previousBest,unsaved);
    else if(done) note.textContent='Out of fuel · '+crew+'/3 aboard. '+(crew===3?'Save a route home.':'Try leaving a star behind.');
    else if(!message && s.at===PORT) note.textContent='Lighthouse reached too soon. Rescue all three crews and return.';
    else note.innerHTML=message || (crew===3?'All aboard! Sail to '+svg('P')+' to finish. Stars add 300 each.':
      'Tap mint tiles. Get 3 '+svg('R')+' then '+svg('P')+'. H = High, L = Low. Move or wait: −1 fuel. ★ +300.');
    if(done && !won && unsaved) note.textContent+=' Record not saved.';
    action.textContent=done?'Replay':'Wait −1';
    undo.hidden=done;
    undo.disabled=!s.turn;
    restart.textContent=won?'Challenge ↗':'Restart';
    restart.hidden=done&&!won;
    copy.hidden=true;
  }
  function move(i){
    const s=current(), next=sail(run,s,i);
    if(next===s){
      render(run.cells[i]==='#'?'Reef ahead. Sail around the rocks.':!open(run.cells[i],s.turn)?
        'Gate closed. Wait or sail until '+(run.cells[i]==='H'?'High':'Low')+' tide.':'Choose a mint neighbor. Use Wait to change the tide.');
      return;
    }
    history.push(next);
    if(next.status!=='playing'){
      ({previousBest,personal,unsaved}=saveRescue(key,next.score,best,record,track,run.key));
    }
    render(unsaved ? 'Rescue complete · record could not be saved on this device.' : '');
    vibrate(next.mask!==s.mask?'medium':'light');
    if(next.status!=='playing'||next.mask!==s.mask) beep(next.status==='lost'?180:next.status==='won'?880:600,.12);
  }
  function replay(){history=[initial];personal=false;unsaved=false;render();}
  tiles.forEach((b,i)=>b.onclick=()=>{if(current().at!==i)move(i);});
  undo.onclick=()=>{if(history.length>1){history.pop();render();}};
  action.onclick=()=>current().status==='playing'?move(current().at):replay();
  restart.onclick=async()=>{
    const s=current();
    if(s.status!=='won'){replay();return;}
    const text=challenge(run,s.score,[count(s.mask>>3)+' stars · '+s.turn+' turns']);
    try{
      if(navigator.share){await navigator.share({text});return;}
      await navigator.clipboard.writeText(text);
      if(current()===s) restart.textContent='Copied ✓';
    }catch(error){
      if(error.name==='AbortError'||current()!==s)return;
      copy.value=text;
      copy.hidden=false;
      copy.select();
      copy.scrollIntoView({block:'nearest'});
    }
  };
  render();
  return ()=>mount.replaceChildren();
}
