import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

// Execute the shipped controller with minimal renderer doubles, not a duplicate rules model.
function game(){
 const elements=new Map();
 const el=key=>{if(!elements.has(key))elements.set(key,{textContent:'',value:'low',dataset:{},addEventListener(){}});return elements.get(key)};
 const meshes=[];
 class V {constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){Object.assign(this,{x,y,z})}static Zero(){return new V()}static Distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)}}
 let tick,now=0;
 class E {setHardwareScalingLevel(){}resize(){}runRenderLoop(fn){tick=fn}}
 class S {render(){}}
 const mesh=name=>{const m={name,position:new V(),rotation:{},enabled:true,setEnabled(v){this.enabled=v},isEnabled(){return this.enabled}};meshes.push(m);return m};
 const context={Engine:E,Scene:S,FreeCamera:class{setTarget(){}},Vector3:V,Color4:class{},Color3:{FromHexString(){return {scale(){}}}},HemisphericLight:class{},StandardMaterial:class{},CreateBox:mesh,CreateSphere:mesh,document:{querySelector:el,querySelectorAll:()=>[],body:{dataset:{}},addEventListener(){}},addEventListener(){},performance:{now:()=>now},devicePixelRatio:1};
 vm.createContext(context);vm.runInContext(readFileSync('src/salvage-reactor.js','utf8').replace(/^import .*;$/gm,''),context);
 const run=code=>vm.runInContext(code,context);
 return {run,el,step(){now+=40;tick()},meshes};
}
test('cargo capacity, dock banking, victory and retry',()=>{
 const g=game();g.run('start()');
 for(let trip=0;trip<3;trip++){
 for(let i=0;i<4;i++){g.run(`pilot.position.set(cargo[${trip*4+i}].position.x,0,cargo[${trip*4+i}].position.z)`);g.step()}
 assert.equal(g.run('bag'),4);
 g.run('pilot.position.set(0,0,-9)');g.step();assert.equal(g.run('bank'),(trip+1)*4);
 }
 assert.equal(g.run('mode'),'over');assert.match(g.el('#message').textContent,/Mission complete/);
 g.run('start();pause();start()');assert.equal(g.el('#pause').textContent,'Pause');assert.equal(g.run('bank'),0);
});
test('pause freezes oxygen, oxygen loss ends mission',()=>{
 const g=game();g.run('start();pause()');g.step();assert.equal(g.run('time'),90);
 g.run('pause();time=.01');g.step();assert.equal(g.run('mode'),'over');assert.equal(g.run('time'),0);
});
test('collision protection prevents repeat damage',()=>{
 const g=game();g.run('start();invulnerable=0;pilot.position.set(4,0,0)');g.step();assert.equal(g.run('health'),2);g.step();assert.equal(g.run('health'),2);
});
