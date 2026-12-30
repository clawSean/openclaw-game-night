import test from 'node:test';
import assert from 'node:assert/strict';
import {course,challenge} from '../public/games/daily-tide.js';
import {PEGS} from '../public/games/tidal-salvage.js';
test('daily replay pins UTC date without room data',()=>{
  const run=course('daily-tide','2026-12-30');
  assert.deepEqual(course(run.key),run);
  assert.notDeepEqual(course('daily-tide-20261231').stars,run.stars);
  assert.equal(course('daily-tide-20260230','2026-12-30').date,run.date);
  assert.match(challenge(run,500,['🟡']),/500 pts.*startapp=daily-tide-20261230$/s);
});
test('each course uses every target and valid nearby prizes',()=>{
  for(let day=1;day<=31;day++){
    const {stars,bays}=course('daily-tide-'+(20261200+day));
    assert.equal(new Set(bays).size,5);
    bays.forEach((b,i)=>assert.ok(Math.abs(PEGS[stars[i]][0]-64*b-32)<85));
  }
});
