import test from 'node:test';
import assert from 'node:assert/strict';
import { captain, forecast, tilt, payout, standings } from '../public/games/keel-over.js';
function voyage(course, lead) {
  let bank = [0,0,0,0], saved = [...bank], opening;
  const choices = {crate:0, iron:0, bolt:0}; let spills = 0;
  for(let leg=0;leg<3;leg++) {
    opening=[...bank]; let board=[];
    const stocks=bank.map(()=>({iron:2,bolt:1}));
    for(let turn=0;turn<24;turn++) {
      const round=Math.floor(turn/4), p=(lead+leg+turn+round)%4;
      const sea=forecast(leg,round,course), cell=captain(board,p,sea,stocks[p],round);
      const kind=cell.kind||'crate'; choices[kind]++;
      if(cell.kind) stocks[p][kind]--;
      const move=tilt(board,cell,p,sea); board=move.after; spills+=move.lost.length;
      if(turn%4===3) {
        const earned=payout(board,sea,4,turn===23);
        bank=bank.map((n,i)=>n+earned[i]);
        if(turn===23) for(const c of board) saved[c.player]++;
      }
    }
  }
  return {bank,saved,winners:standings(bank,saved,opening),choices,spills};
}
test('four-seat fixed charts are label-equivariant over every lead in the 12-chart cycle',()=>{
  const wins=[0,0,0,0]; let ties=0, spills=0; const choices={crate:0,iron:0,bolt:0};
  for(let course=0;course<12;course++) {
    const baseline=voyage(course,0);
    for(let lead=0;lead<4;lead++) {
      const actual=voyage(course,lead);
      assert.deepEqual(actual.bank.map((_,p)=>actual.bank[(p+lead)%4]),baseline.bank);
      assert.deepEqual(actual.saved.map((_,p)=>actual.saved[(p+lead)%4]),baseline.saved);
      for(const p of actual.winners) wins[p]+=1/actual.winners.length;
      ties+=actual.winners.length>1; spills+=actual.spills;
      for(const k in choices) choices[k]+=actual.choices[k];
    }
  }
  assert.ok(wins.every(n=>n===wins[0]));
  console.log(JSON.stringify({matches:48,placementsPerMatch:72,wins,ties,spills,choices,scope:'Identical deterministic captain policies; lead rotation, not within-match seat equality or human fun/duration.'}));
});
