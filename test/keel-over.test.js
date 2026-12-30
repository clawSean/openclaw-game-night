import test from 'node:test';
import assert from 'node:assert/strict';
import {tilt,captain} from '../public/games/keel-over.js';

test('preview rejects occupied or impossible placements; diagonal slide preserves ownership',()=>{
  const cargo=[{x:-2,z:2,player:1}];
  assert.equal(tilt(cargo,cargo[0],0),null);
  assert.equal(tilt(cargo,{x:0,z:3},0),null);
  const t=tilt(cargo,{x:-1,z:1},0);
  assert.deepEqual(t.after,[{x:-2,z:2,player:0}]);
  assert.deepEqual(t.lost,[{x:-3,z:3,player:1}]);
  assert.equal(cargo[0].x,-2);
});
test('2–4 captains can finish every turn without overlapping cargo',()=>{
  for(let players=2;players<=4;players++){
    let board=[];
    for(let turn=0;turn<players*5;turn++){
      const player=turn%players,move=tilt(board,captain(board,player),player);
      assert.equal(move.after.length+move.lost.length,board.length+1);
      assert.equal(new Set(move.after.map(c=>[c.x,c.z].join())).size,move.after.length);
      board=move.after;
    }
  }
});
test('ballast keeps an overloaded edge from making a slide unavoidable',()=>{
  const b=[-1,0,1].map(z=>({x:2,z,player:0}));
  assert.equal(tilt(b,{x:0,z:0},1).dx,0);
  assert.equal(tilt(b,{x:1,z:0},1).dx,1);
});
