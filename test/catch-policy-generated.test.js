import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { markets, start, cut, pick, settle, splitter } from '../public/games/cut-the-catch.js';
// Independent exhaustive tree oracle, deliberately without memoization.
function oracle(s) {
  if (s.round === 6) return s.players[0].score - s.players[1].score;
  const outcomes = [];
  for (let m = 1; m <= 31; m++) {
    const a = oracle(settle(s, m)), b = oracle(settle(s, 63-m));
    outcomes.push(splitter(s) ? Math.max(a,b) : Math.min(a,b));
  }
  return splitter(s) ? Math.min(...outcomes) : Math.max(...outcomes);
}
test('generated unseen trays: exact two-round oracle, both roles and hold capacity edges', () => {
  let seed = 0x719ac4;
  const next = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0);
  let maxMs = 0, cases = 0;
  const index = markets.length;
  markets.push([]);
  try {
    for (let trial=0; trial<8; trial++) {
      markets[index] = Array.from({length:6},()=>Array.from({length:6},()=>1+(next()>>>16)%4));
      for (const mirror of [false,true]) {
        const s = {...start(index,mirror),round:4};
        s.players[0].hold = trial%2 ? [1,2,3,4] : [];
        s.players[1].hold = trial%3 ? [2,4] : [1,2,3,4];
        const before = JSON.stringify(s), t=performance.now();
        const m = cut(s), chosen = pick(s,m);
        maxMs = Math.max(maxMs,performance.now()-t);
        assert.equal(cut(s),m); assert.equal(pick(s,m),chosen);
        assert.ok(m>=1 && m<=31); assert.ok(chosen===m || chosen===63-m);
        assert.equal(oracle(settle(s,chosen)),oracle(s));
        assert.equal(JSON.stringify(s),before); cases++;
      }
    }
    const t=performance.now(); cut(start(index));
    console.log(JSON.stringify({generatedOracleCases:cases,maxDecisionPairMs:maxMs,fullHorizonCutMs:performance.now()-t}));
  } finally { markets.pop(); }
});
