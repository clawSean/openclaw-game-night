import test from 'node:test';
import assert from 'node:assert/strict';
import {portCount, turnPlayer, captain, forecast, tilt, payout, standings} from '../public/games/keel-over.js';
test('actual schedule gives every relative seat equal placements, round closes and dock closes',()=>{
 for(let seats=2;seats<=4;seats++) for(let lead=0;lead<seats;lead++) {
  const placements=Array(seats).fill(0), closes=[...placements], docks=[...placements];
  for(let leg=0;leg<portCount(seats);leg++) for(let turn=0;turn<seats*6;turn++) {
   const p=turnPlayer(seats,lead,leg,turn); placements[p]++;
   if(turn%seats===seats-1) closes[p]++;
   if(turn===seats*6-1) docks[p]++;
  }
  assert.deepEqual(docks,Array(seats).fill(1));
  assert.deepEqual(closes,Array(seats).fill(6));
  assert.deepEqual(placements,Array(seats).fill(seats*6));
 }
});
test('fixed-lead full matches measure relative-position outcomes, not relabeled leads',()=>{
 for(let seats=2;seats<=4;seats++) {
  const wins=Array(seats).fill(0);
  for(let course=0;course<12;course++) {
   let bank=Array(seats).fill(0),saved=[...bank],opening;
   for(let leg=0;leg<portCount(seats);leg++) {
    opening=[...bank]; let board=[]; const stock=bank.map(()=>({iron:2,bolt:1}));
    for(let turn=0;turn<seats*6;turn++) {
     const p=turnPlayer(seats,0,leg,turn),round=Math.floor(turn/seats),sea=forecast(leg,round,course);
     const cell=captain(board,p,sea,stock[p],round); if(cell.kind) assert.ok(stock[p][cell.kind]-->0);
     const move=tilt(board,cell,p,sea); assert.ok(move); board=move.after;
     if(turn%seats===seats-1) {
      const dock=turn===seats*6-1,earned=payout(board,sea,seats,dock);
      bank=bank.map((n,i)=>n+earned[i]); if(dock) for(const c of board) saved[c.player]++;
     }
    }
   }
   const winners=standings(bank,saved,opening); for(const p of winners) wins[p]+=1/winners.length;
  }
  console.log(JSON.stringify({seats,fixedLead:0,charts:12,wins,scope:'Measured outcomes, not proof of equal win rates or human fun'}));
 }
});
