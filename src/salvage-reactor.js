import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';

const canvas=document.querySelector('canvas'), hud=document.querySelector('#hud'), message=document.querySelector('#message');
let engine;
try { engine=new Engine(canvas,true); } catch { message.textContent='WebGL unavailable. Return to the arcade to play a 2D game.'; throw new Error('WebGL unavailable'); }
const scene=new Scene(engine);scene.clearColor=new Color4(.02,.06,.1,1);
const camera=new FreeCamera('camera',new Vector3(0,24,-18),scene);camera.setTarget(Vector3.Zero());
new HemisphericLight('light',new Vector3(0,1,0),scene);
function material(name,color){const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.emissiveColor=m.diffuseColor.scale(.2);return m;}
const teal=material('pilot','#4df5dc'), gold=material('cargo','#ffe077'), red=material('machinery','#ff6655'), blue=material('floor','#173949');
const floor=CreateBox('floor',{width:22,depth:22,height:.2},scene);floor.position.y=-.6;floor.material=blue;
const dock=CreateBox('dock',{width:4,depth:3,height:.3},scene);dock.position.set(0,-.3,-9);dock.material=teal;
const pilot=CreateSphere('pilot',{diameter:.9,segments:16},scene);pilot.material=teal;
const cargo=Array.from({length:12},(_,i)=>{const m=CreateSphere('cargo'+i,{diameter:.6,segments:12},scene);m.material=gold;const a=i*Math.PI/6;m.position.set(Math.cos(a)*7,0,Math.sin(a)*7);return m;});
const hazards=Array.from({length:8},(_,i)=>{const m=CreateBox('arm'+i,{width:1.2,height:1,depth:1.2},scene);m.material=red;return m;});
const decor=Array.from({length:160},(_,i)=>{const m=CreateBox('reef'+i,{size:.18},scene);m.material=blue;m.position.set(Math.sin(i*2.4)*10,-.2,Math.cos(i*2.4)*10);return m;});
let mode='ready',time=90,bank=0,bag=0,health=3,invulnerable=0,t=0,last=performance.now();const keys=new Set();
function status(){hud.textContent=`${Math.ceil(time)}s oxygen · ${bank}/12 banked · ${bag}/4 cargo · ${health} hull`;document.body.dataset.mode=mode;document.body.dataset.bank=bank;}
function start(){keys.clear();document.querySelector('#pause').textContent='Pause';mode='running';time=90;bank=bag=t=0;health=3;invulnerable=2;pilot.position.set(0,0,-9);cargo.forEach(m=>m.setEnabled(true));message.textContent='Gold spheres are cargo. Return to the teal dock to bank. Red cubes damage hull.';last=performance.now();status();}
function pause(){if(mode==='running'){mode='paused';message.textContent='Paused. Press Resume to continue.';}else if(mode==='paused'){mode='running';last=performance.now();message.textContent='Return cargo to the dock.';}document.querySelector('#pause').textContent=mode==='paused'?'Resume':'Pause';status();}
document.querySelector('#start').onclick=start;document.querySelector('#pause').onclick=pause;
function quality(){const high=document.querySelector('select').value==='high';engine.setHardwareScalingLevel(high?1/Math.min(devicePixelRatio,1.5):1.5);decor.forEach((m,i)=>m.setEnabled(high||i<32));engine.resize();}document.querySelector('select').onchange=quality;quality();
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.key==='Escape')pause();});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(b.dataset.key);}
addEventListener('blur',()=>{keys.clear();if(mode==='running')pause();});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='running')pause();});addEventListener('resize',()=>engine.resize());
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();mode='lost';message.textContent='Graphics context lost. Reload to recover.';document.querySelectorAll('button').forEach(b=>b.disabled=true);});
engine.runRenderLoop(()=>{const now=performance.now(),dt=Math.min(.04,(now-last)/1000);last=now;
if(mode==='running'){time-=dt;t+=dt;invulnerable=Math.max(0,invulnerable-dt);let x=Number(keys.has('arrowright')||keys.has('d'))-Number(keys.has('arrowleft')||keys.has('a')),z=Number(keys.has('arrowup')||keys.has('w'))-Number(keys.has('arrowdown')||keys.has('s'));const norm=Math.hypot(x,z)||1;pilot.position.x=Math.max(-10,Math.min(10,pilot.position.x+x/norm*dt*5));pilot.position.z=Math.max(-10,Math.min(10,pilot.position.z+z/norm*dt*5));
for(const m of cargo)if(m.isEnabled()&&bag<4&&Vector3.Distance(m.position,pilot.position)<1){m.setEnabled(false);bag++;}
if(Math.abs(pilot.position.x)<2&&pilot.position.z<-7.5&&bag){bank+=bag;bag=0;message.textContent='Cargo banked. Head back out!';}
hazards.forEach((m,i)=>{const a=t*(i<4?.35:-.5)+i*Math.PI/2,r=i<4?4:8;m.position.set(Math.cos(a)*r,0,Math.sin(a)*r);m.rotation.y=a;if(invulnerable===0&&Vector3.Distance(m.position,pilot.position)<1){health--;invulnerable=2;message.textContent='Hull hit! Two seconds of protection.';}});
pilot.visibility=invulnerable>0?.6:1;
if(time<=0||health<=0||bank===12){mode='over';time=Math.max(0,time);message.textContent=bank===12?'All cargo recovered! Mission complete.':`Mission ended: ${bank} cargo secured. Try a safer route.`;}status();}scene.render();});
status();
