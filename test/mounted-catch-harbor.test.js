import test from 'node:test';
import assert from 'node:assert/strict';
import {mountCatch,start,play,cut} from '../public/games/cut-the-catch.js';
const element=()=>({setAttribute(){},focus(){},scrollIntoView(){},get innerHTML(){return this.html||'';},set innerHTML(v){this.html=v;this.textContent=v.replace(/<[^>]*>/g,'');}});
test('Harbor actual delegated click handler settles cutter and chooser allocations',()=>{
 const root={...element(),querySelector:()=>element()};
 const mount={querySelector:()=>root};
 mountCatch({mount});
 const click=act=>root.onclick({target:{closest:()=>({dataset:{act},disabled:false})}});
 let state=start();
 for(let round=0;round<6;round++){
  const m=cut(state,"harbor");
  if(round%2===0){for(let bit=0;bit<6;bit++)if(m&(1<<bit))click(String(bit));click('seal');state=play(state,m,"harbor");}
  else {const side=round===3?'A':'B';click(side);state=play(state,side==='B'?63-m:m,'harbor');}
  const tokens=html=>[...html.matchAll(/aria-label="(?:Clam|Fish|Crab|Squid) ([1-4])"/g)].map(m=>Number(m[1]));
  const cards=[...root.innerHTML.matchAll(/<article>(.*?)<\/article>/g)].map(m=>m[1]);
  assert.equal(cards.length,2);
  cards.forEach((card,i)=>{assert.deepEqual(tokens(card),state.players[i].hold);assert.ok(card.includes('<strong>'+state.players[i].score+'</strong>'));});
  const receipts=[...root.innerHTML.matchAll(/<div class="receipt"><small>TRAY .*?<\/small>(.*?)<\/div><\/div>/g)];
  assert.equal(receipts.length,state.log.length);
  receipts.forEach((receipt,i)=>{
   const rows=receipt[1].split('</div><div>');assert.equal(rows.length,2);
   rows.forEach((row,j)=>{
    const p=state.log[i].players[j];
    assert.ok(row.startsWith(j?'Pike ':'<div>You '));
    assert.deepEqual(tokens(row),state.log[i].cargo[j]);
    assert.ok(row.endsWith(' → +'+p.gain+' (orders: '+p.contracts+' · pairs: '+p.pairs+')'));
   });
  });
  assert.ok(root.innerHTML.includes('Last tray · You +'+state.players[0].gain+' · Pike +'+state.players[1].gain));
 }
 assert.ok(root.innerHTML.includes(state.players[0].score+' to '+state.players[1].score));
});
