import test from 'node:test';
import assert from 'node:assert/strict';
import {markets,start,cut,pick,settle,splitter,result} from '../public/games/cut-the-catch.js';
function oracle(s,end){
 if(s.round===end)return s.players[0].score-s.players[1].score;
 const pairs=Array.from({length:31},(_,i)=>[oracle(settle(s,i+1),end),oracle(settle(s,62-i),end)]);
 return splitter(s)?Math.min(...pairs.map(p=>Math.max(...p))):Math.max(...pairs.map(p=>Math.min(...p)));
}
test('Harbor uses exactly the current tray, both roles on unseen openings; later trays cannot affect choice',()=>{
 let seed=421;const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const index=markets.length;markets.push([]);
 try{
 for(let trial=0;trial<8;trial++){
 markets[index]=Array.from({length:6},()=>Array.from({length:6},()=>1+(next()>>>16)%4));
 for(const mirror of [false,true]){
 const s=start(index,mirror),before=JSON.stringify(s),m=cut(s,'harbor'),p=pick(s,m,'harbor');
 assert.equal(oracle(settle(s,p),1),oracle(s,1));
 const saved=markets[index].slice(1);
 markets[index].splice(1,5,...saved.map(row=>row.map(v=>5-v)));
 assert.equal(cut(s,'harbor'),m);assert.equal(pick(s,m,'harbor'),p);
 markets[index].splice(1,5,...saved);
 assert.equal(JSON.stringify(s),before);
 }
 }
 }finally{markets.pop();}
});
test('Tie result contract ignores unequal leftover holdings',()=>{
 const s={...start(),round:6,players:[{score:42,hold:[4]},{score:42,hold:[]}]};
 assert.equal(result(s),'Shared win');
});
test('every shipped opening and role has a winning response to Harbor Pike',()=>{
 for(let market=0;market<3;market++)for(const mirror of [false,true]){
 const memo=new Map();
 function best(s){
 if(s.round===6)return 0;
 const key=s.round+':'+s.players.map(p=>p.hold.join('')).join(':');
 if(memo.has(key))return memo.get(key);
 const split=splitter(s),m=split?cut(s,'harbor'):null;
 const allocations=split?[m,63-m]:Array.from({length:62},(_,i)=>pick(s,i+1,'harbor'));
 const value=Math.max(...allocations.map(mask=>{
 const after=settle(s,mask);
 return after.players[0].gain-after.players[1].gain+best(after);
 }));
 memo.set(key,value);return value;
 }
 assert.ok(best(start(market,mirror))>0,JSON.stringify({market,mirror}));
 }
});
