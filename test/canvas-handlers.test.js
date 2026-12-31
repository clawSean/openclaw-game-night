import test from 'node:test';
import assert from 'node:assert/strict';
import {mountKeel} from '../public/games/keel-over.js';
import {mountRun} from '../src/riptide-run.js';
globalThis.matchMedia=()=>({matches:true});globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
function harness(){
 const nodes=new Map(),groups=new Map(),attrs=new Map();
 const ctx=new Proxy({}, {get:(_,key)=>key==='measureText'?()=>({width:20}):key.startsWith('create')?()=>({addColorStop(){}}):(...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),'finite drawing coordinates');}});
 const node=()=>({setAttribute(k,v){attrs.set(this+':'+k,v);this[k]=v;},getContext:()=>ctx,getBoundingClientRect:()=>({left:0,top:0,width:500,height:550}),setPointerCapture(){},hasPointerCapture:()=>true,focus(){}});
 return {nodes,groups,mount:{dataset:{},querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s);},querySelectorAll(s){if(!groups.has(s))groups.set(s,Array.from({length:s==='nav button'?4:3},node));return groups.get(s);},replaceChildren(){}}};
}
test('Keel mounted bracket handler visits every opening vacancy and Enter begins commit',t=>{
 t.mock.method(globalThis,'matchMedia',()=>({matches:true}),{});
 const h=harness();mountKeel({mount:h.mount,beep(){},vibrate(){}});
 h.groups.get('nav button')[1].onclick();
 const seen=new Set(),canvas=h.nodes.get('canvas'),button=h.nodes.get('#koPlay');
 for(let i=0;i<25;i++){canvas.onkeydown({key:']',preventDefault(){}});seen.add(button.textContent);}
 assert.equal(seen.size,25);
 canvas.onkeydown({key:'Enter',repeat:false});
 assert.equal(button.disabled,true);
});
test('reef mounted pointer/key handlers retain finite drag and ignore native controls/repeated V',t=>{
 let key;globalThis.window={addEventListener:(_,f)=>key=f,removeEventListener(){}};
 const h=harness();mountRun({mount:h.mount,beep(){},vibrate(){},track(){}});
 const canvas=h.nodes.get('canvas'),go=h.nodes.get('[data-start]'),jump=h.nodes.get('[data-vault]');
 for(const y of [-1e6,1e6])canvas.onpointermove({pointerId:1,clientX:250,clientY:y});
 let prevented=0;
 key({code:'Space',target:{closest:()=>({})},preventDefault(){prevented++;}});
 assert.equal(prevented,0);assert.equal(h.mount.dataset.mode,'aim');
 const before=jump['aria-pressed'];
 key({code:'KeyV',repeat:true,target:canvas,preventDefault(){prevented++;}});
 assert.equal(jump['aria-pressed'],before);
 key({code:'KeyV',repeat:false,target:canvas,preventDefault(){}});
 assert.notEqual(jump['aria-pressed'],before);
 key({code:'Space',repeat:false,target:canvas,preventDefault(){}});assert.equal(h.mount.dataset.mode,'running');
});

test('Keel occupied deck brackets skip cargo and animation completes without duplicate frame scheduling',t=>{
 let frames=[];
 t.mock.method(globalThis,'requestAnimationFrame',f=>{frames.push(f);return frames.length;});
 t.mock.method(globalThis,'matchMedia',()=>({matches:false}));
 const h=harness();const cleanup=mountKeel({mount:h.mount,beep(){},vibrate(){}});
 h.groups.get('nav button')[1].onclick();
 const canvas=h.nodes.get('canvas'),button=h.nodes.get('#koPlay');
 const key=k=>canvas.onkeydown({key:k,repeat:false,preventDefault(){}});
 // Centre is stable at the first port, so the completed move must occupy C3.
 for(let i=0;i<13;i++)key(']');
 assert.match(button.textContent,/C3$/);
 key('Enter');assert.equal(frames.length,1);assert.equal(button.disabled,true);
 key('Enter');key(']');assert.equal(frames.length,1);
 frames.shift()(performance.now());assert.equal(frames.length,1);assert.equal(button.disabled,true);
 frames.shift()(performance.now()+2000);assert.equal(frames.length,0);
 const seen=new Set();for(let i=0;i<24;i++){key(']');seen.add(button.textContent);assert.equal(button.disabled,false);}
 assert.equal(seen.size,24);assert.ok([...seen].every(x=>!x.endsWith('C3')));
 const last=button.textContent;key(']');key('[');assert.equal(button.textContent,last);
 key('Enter');assert.equal(frames.length,1);frames.shift()(performance.now()+2000);
 assert.equal(frames.length,0);cleanup();
});

test('Keel initial reverse bracket starts at the final vacancy',()=>{
 const h=harness();const cleanup=mountKeel({mount:h.mount,beep(){},vibrate(){}});
 h.groups.get('nav button')[1].onclick();
 const canvas=h.nodes.get('canvas'),button=h.nodes.get('#koPlay');
 canvas.onkeydown({key:'[',preventDefault(){}});assert.match(button.textContent,/E5$/);
 canvas.onkeydown({key:']',preventDefault(){}});assert.match(button.textContent,/A1$/);
 cleanup();
});
