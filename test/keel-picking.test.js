import test from 'node:test';
import assert from 'node:assert/strict';
import {camera, pickTile} from '../public/games/keel-over.js';
test('all projected tile interiors pick correctly at rest and during lean', () => {
  for (const [rx,rz] of [[0,0],[.13,.08],[.355,-.145]]) {
    const project=camera(rx,rz);
    for(let x=-2;x<=2;x++) for(let z=-2;z<=2;z++) {
      for(const [dx,dz] of [[0,0],[.4,.4],[-.4,-.4],[.4,-.4]])
        assert.deepEqual(pickTile(...project(x+dx,z+dz),project),{x,z});
    }
    assert.equal(pickTile(0,0,project),null);
  }
});
