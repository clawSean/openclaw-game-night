import assert from 'node:assert/strict';
import test from 'node:test';
import {course, initial, sail, solve, rescueResult} from '../public/games/daily-tide.js';

const run=course('daily-tide-20261230');
const play=(map,path)=>path.reduce((s,n)=>sail(map,s,n),initial);

test('rocks, wraps, diagonals and closed gates never burn a turn',()=>{
  for(const i of [24,29,25,36,-1]) assert.equal(sail(run,initial,i),initial);
  const blocked=play(run,[31,31]);
  assert.equal(sail(run,blocked,32),blocked);
  assert.equal(play(run,[31,32,31]).at,31); // exit after closure
  assert.equal(play(run,[31,31,31,31,32]).at,32);
});
test('last fuel, no double pickups, terminal lock and exact score',()=>{
  const path=solve(run);
  const win=play(run,path);
  assert.equal(win.score,1420);
  assert.equal(sail(run,win,5),win);
  const exact=play({...run,fuel:path.length},path);
  assert.equal(exact.score,1400);
  const lost=play({...run,fuel:path.length-1},path);
  assert.equal(lost.status,'lost');
  assert.equal(lost.score,0);
  assert.equal(play(run,[31,25,19,25,19]).mask,run.items[19]);
  assert.equal(sail(run,{...initial,at:4},5).status,'playing');
});
test('a year of pinned rescue charts: solve, compare priorities and time gates',()=>{
  const boards=new Set();
  let blocked=0,tradeoff=0,waits=0,slowLoss=0;
  for(let d=0;d<365;d++){
    const date=new Date(Date.UTC(2027,0,1+d)).toISOString().slice(0,10);
    const map=course('daily-tide',date);
    assert.deepEqual(map,course(map.key));
    boards.add(map.cells.join(''));
    const full=solve(map), direct=solve(map,7), rush=solve(map,63,true);
    assert.equal(play(map,full).score,1420,date);
    assert.equal(play(map,direct).status,'won',date);
    assert.equal(full.length,map.par);
    assert.ok([24,31].some(i=>sail(map,initial,i)!==initial));
    if(rush.length<full.length)blocked++;
    if(direct.length+4<=full.length && play(map,direct).score<1420)tradeoff++;
    if(full.some((n,i)=>n===(i?full[i-1]:30)))waits++;
    if(play(map,[30,30,30,30,...full]).status==='lost')slowLoss++;
  }
  console.log({boards:boards.size,blocked,tradeoff,waits,slowLoss});
  assert.equal(boards.size,365);
  assert.ok(blocked>340 && tradeoff>340 && waits>100);
  assert.equal(slowLoss,365);
});

test('rescue result explains perfect routes and equal records honestly',()=>{
  const won=play(run,solve(run));
  assert.match(rescueResult(run,won,0), /Perfect rescue!.*New best.*3\/3 stars/);
  assert.match(rescueResult(run,won,won.score), /Best matched/);
  assert.doesNotMatch(rescueResult(run,won,won.score), /New best/);
  assert.doesNotMatch(rescueResult(run,{...won,turn:run.par+1}), /Perfect rescue/);
  assert.doesNotMatch(rescueResult(run,{...won,mask:7}), /Perfect rescue/);
  assert.doesNotMatch(rescueResult(run,won,won.score+10), /New best|Best matched/);
});
