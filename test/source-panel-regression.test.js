import test from 'node:test';
import assert from 'node:assert/strict';
import {start,settle,pick,play,cut,splitter} from '../public/games/cut-the-catch.js';
import {saveRescue,rescueResult} from '../public/games/daily-tide.js';
const margin = s => s.players[0].score-s.players[1].score;
test('Pike evaluates both assignments with asymmetric final holds',()=>{
 const s={...start(0,true),round:5,players:[{score:60,hold:[3]},{score:30,hold:[1,3,4]}]};
 for(let m=1;m<63;m++) assert.equal(margin(play(s,m)),Math.min(margin(settle(s,m)),margin(settle(s,63-m))));
});
test('face policy chooser and cutter optimize both actual allocations',()=>{
 for(let pier=0;pier<3;pier++) for(const mirror of [false,true]){
  const s=start(pier,mirror);
  const val=m=>{const t=settle(s,m); return t.log[0].cargo[0].reduce((a,b)=>a+b,0)-t.log[0].cargo[1].reduce((a,b)=>a+b,0);};
  for(let m=1;m<63;m++) assert.equal(val(pick(s,m,'face')),splitter(s)?Math.max(val(m),val(63-m)):Math.min(val(m),val(63-m)));
  const outcomes=Array.from({length:31},(_,i)=>splitter(s)?-Math.max(val(i+1),val(62-i)):Math.min(val(i+1),val(62-i)));
  const m=cut(s,'face');assert.equal(outcomes[m-1],Math.max(...outcomes));
 }
});
test('record and telemetry failure cannot throw away a rescue',()=>{
 const result=saveRescue('x',1420,()=>1200,()=>{throw Error('QuotaExceededError');},()=>{throw Error('offline');},'daily');
 assert.deepEqual(result,{previousBest:1200,personal:false,unsaved:true});
});

test('unsaved terminal result never claims a saved record',()=>{
 const text=rescueResult({par:17},{status:'won',mask:63,score:1420,turn:17},1200,true);
 assert.match(text,/Perfect rescue.*1420.*Record not saved/);assert.doesNotMatch(text,/New best|Best matched/);
});
