import { Engine } from '@babylonjs/core/Engines/engine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder.js';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
export function mountRun({mount,record,track}) {
mount.innerHTML=`<section class="riptide"><style>
.riptide{max-width:640px;margin:auto}.riptide canvas{width:100%;height: min(40vh,380px);display:block;border-radius:20px;background:#061c2c;touch-action:none}.riptide .hud{display:flex;justify-content:space-between;padding:12px;color:#ffd77d;font-weight:800}.riptide nav{display:flex;gap:12px;margin:12px 0}.riptide button{flex:1;min-height:52px;touch-action:manipulation}.riptide p{line-height:1.3;font:14px/1.3 system-ui;margin:8px 0}.riptide .message{min-height:36px}.riptide .hud{padding:8px;font:700 14px system-ui}
@media(max-height:700px){.riptide canvas{height:32svh}.riptide nav{margin:5px 0}.riptide button{min-height:44px}.riptide p{margin:4px 0;font-size:13px}.riptide .hud{padding:4px}.riptide p b,.riptide p br{display:none}}
</style><p><b>RIPTIDE RUN · 3D</b><br>Violet +20 bonus. Dodge coral fans. Switch lanes with ← → or the buttons.</p><div class="hud"><span class="score">0 pearls</span><span class="best"></span></div><canvas aria-label="Three lane ocean course"></canvas><p class="message" role="status">Ride for 60 seconds. How many pearls can you collect?</p><nav><button data-left aria-label="Move left">← Left</button><button data-right aria-label="Move right">Right →</button></nav><nav><button data-start>Start run</button><button data-pause disabled>Pause</button></nav></section>`;
const $=s=>mount.querySelector(s), canvas=$('canvas');
let engine;
try { engine=new Engine(canvas,true,{stencil:true}); } catch { $('.message').textContent='3D is unavailable on this browser. Use Back to choose another cabinet.'; mount.querySelectorAll('button').forEach(b=>b.disabled=true); return ()=>{}; }
engine.setHardwareScalingLevel(1/Math.min(devicePixelRatio,1.5));
const scene=new Scene(engine);scene.clearColor=new Color4(.018,.065,.105,1);
scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=22;scene.fogEnd=48;scene.fogColor=new Color3(.018,.065,.105);
const camera=new FreeCamera('fixed',new Vector3(0,9,-11),scene);camera.setTarget(new Vector3(0,0,11));
new HemisphericLight('sun',new Vector3(0,1,-.5),scene).intensity=1.2;
function mat(name,color){const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.emissiveColor=m.diffuseColor.scale(.18);return m;}
const bonusMat=mat('moon pearl','#b790ff');
bonusMat.emissiveColor=Color3.FromHexString('#8955dc');
const gold=mat('pearl','#ffdc76'), coral=mat('hazard','#ff6559'), teal=mat('rider','#60ffe0'), floor=mat('trench','#123747'), line=mat('lane','#286478');
const ground=CreateBox('ocean',{width:9,height:.2,depth:65},scene);ground.position.z=20;ground.position.y=-.6;ground.material=floor;
for(const x of [-4.3,-1.4,1.4,4.3]){const m=CreateBox('guide',{width:.06,height:.04,depth:65},scene);m.position.set(x,-.46,20);m.material=line;}
const rider=CreateSphere('rider',{diameter:1.1,segments:12},scene);rider.scaling.z=1.5;rider.material=teal;
for(const x of [-.65,.65]){const claw=CreateSphere('claw',{diameter:.55,segments:8},scene);claw.parent=rider;claw.position.set(x,0,.35);claw.material=teal;}
// Bounded scenery pool: all decoration stays outside the playable lanes.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenery=[];
const reef=mat('reef','#985bb5'), kelp=mat('kelp','#24a89d');
for(let i=0;i<24;i++){
 const side=i%2?1:-1,z= i*2.5;
 const rock=CreateSphere('reef-spire',{diameter:1,segments:6},scene);
 rock.position.set(side*(5.4+(i%3)*.5),.15,z);
 rock.scaling.set(1+(i%3)*.25,1.8+(i%4)*.65,1.4);
 rock.material=i%3?reef:kelp;scenery.push(rock);
}
const wake=[];
for(let i=0;i<12;i++){
 const bubble=CreateSphere('wake',{diameter:.12,segments:6},scene);
 bubble.material=teal;bubble.setEnabled(!reducedMotion);wake.push(bubble);
}
for(const x of [-.26,.26]){
 const eye=CreateSphere('eye',{diameter:.2,segments:8},scene);
 eye.parent=rider;eye.position.set(x,.43,.48);eye.material=gold;
}
let lane=1,score=0,chain=0,elapsed=0,spawn=0,mode='ready',objects=[],last=performance.now(),best=0,serial=0;
try{best=Number(localStorage.getItem('clawcade:riptide-run:best-violet'))||0;}catch{}
function hud(){ $('.score').textContent=score+' pts · streak '+chain;$('.best').textContent='BEST '+best;mount.dataset.lane=lane;mount.dataset.mode=mode;mount.dataset.score=score;}
function change(d){if(mode==='running'){lane=Math.max(0,Math.min(2,lane+d));hud();}}
function pause(){if(mode==='running'){mode='paused';$('[data-start]').disabled=false;$('.message').textContent='Current paused. Resume when ready.';$('[data-pause]').textContent='Resume';}else if(mode==='paused'){mode='running';$('[data-start]').disabled=true;$('.message').textContent='Gold spheres score. Violet +20. Dodge red coral.';last=performance.now();$('[data-pause]').textContent='Pause';}hud();}
function start(){if(mode==='running'||mode==='lost')return;for(const o of objects)o.mesh.dispose();objects=[];rider.position.x=0;lane=1;score=chain=elapsed=serial=0;spawn=.2;mode='running';$('[data-start]').disabled=true;$('[data-start]').textContent='Restart run';$('[data-pause]').disabled=false;$('[data-pause]').textContent='Pause';$('.message').textContent='Gold spheres score. Violet +20. Dodge red coral.';last=performance.now();hud();}
function end(won=false){mode='over';$('[data-start]').disabled=false;record?.('riptide-run',score);track?.('riptide-finish',{score,elapsed});best=Math.max(best,score);try{localStorage.setItem('clawcade:riptide-run:best-violet',best);}catch{}$('.message').textContent=(won?'Current conquered! ':'Caught by coral! ')+score+' points. Try a different lane and ride again.';$('[data-start]').textContent='Ride again';$('[data-pause]').disabled=true;hud();}
$('[data-left]').onclick=()=>change(-1);$('[data-right]').onclick=()=>change(1);$('[data-start]').onclick=start;$('[data-pause]').onclick=pause;
const key=e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('a,input,textarea,select')||(e.target.closest?.('button')&&!e.key.startsWith('Arrow'))||(e.repeat&&e.key==='Enter'))return;if(['ArrowLeft','ArrowRight','a','d','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='a')change(-1);else if(e.key==='ArrowRight'||e.key==='d')change(1);else if(e.key==='Enter')start();else pause();}};
const visibility=()=>{if(document.hidden&&mode==='running')pause();};
const blur=()=>{if(mode==='running')pause();};
window.addEventListener('keydown',key);document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',blur);
const resize=()=>engine.resize();window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();mode='lost';mount.querySelectorAll('button').forEach(b=>b.disabled=true);$('.message').textContent='Graphics interrupted. Reopen this cabinet to restore 3D.';hud();});
hud();engine.resize();
engine.runRenderLoop(()=>{
const now=performance.now(),dt=Math.min((now-last)/1000,.04);last=now;
if(mode==='running'){
elapsed+=dt;
for(const rock of scenery){rock.position.z-=reducedMotion?0:dt*8;if(rock.position.z < -8)rock.position.z+=60;}
rider.rotation.z=(reducedMotion?0:1)*((lane-1)*2.8-rider.position.x)*-.12;
for(let i=0;i<wake.length;i++){const b=wake[i],t=(elapsed*2+i/12)%1;b.position.set(rider.position.x+Math.sin(i*5)*t*.7,-.1+t*.3,-.7-t*3);b.scaling.setAll(1-t*.7);}
if(elapsed>=60){end(true);scene.render();return;}spawn-=dt;rider.position.x+=( (lane-1)*2.8-rider.position.x)*Math.min(1,dt*20);
if(spawn<=0){spawn=1.25;const hazardLane=serial<2?serial:Math.floor(Math.random()*3);const bonusLane=serial<2?-1:(hazardLane+1+Math.floor(Math.random()*2))%3;
serial++;for(let l=0;l<3;l++){const hazard=l===hazardLane;const mesh=hazard?CreateSphere('coral',{diameter:1,segments:6},scene):CreateSphere('pearl',{diameter:.7,segments:8},scene);if(hazard){
 for(const side of [-1,0,1]){
 const branch=CreateBox('staghorn',{width:.23,height:1.05,depth:.26},scene);
 branch.parent=mesh;branch.position.set(side*.48,.46,0);branch.rotation.z=-side*.42;branch.material=coral;
 }
}
const bonus=l===bonusLane;
if(bonus){mesh.scaling.set(1.38,1.72,1.38);}
mesh.material=hazard?coral:bonus?bonusMat:gold;mesh.position.set((l-1)*2.8,0,38);objects.push({mesh,l,hazard,bonus,passed:false});}}
for(const o of objects){o.mesh.position.z-=dt*Math.min(13,8+elapsed*.055);if(!o.hazard)o.mesh.rotation.y+=dt;
if(!o.passed&&o.mesh.position.z<.65){o.passed=true;if(o.l===lane){if(o.hazard){o.mesh.setEnabled(false);end();break;}chain++;const gain=10+Math.min(chain,10)*2+(o.bonus?20:0);score+=gain;o.mesh.setEnabled(false);$('.message').textContent=o.bonus?'Violet pearl! +'+gain+' · '+Math.ceil(60-elapsed)+'s left':chain%5===0?'🌊 '+chain+' pearl streak! Keep surfing!':'+'+(10+Math.min(chain,10)*2)+' · '+Math.max(0,Math.ceil(60-elapsed))+' seconds to the reef exit';hud();}else if(!o.hazard&&o.l===((lane+1)%3)){/* visual only */}}
}
objects=objects.filter(o=>{if(o.mesh.position.z < -5){o.mesh.dispose();return false;}return true;});
}
scene.render();if(!(Number(mount.dataset.render)>0))mount.dataset.render=String(scene.getActiveIndices());});
return ()=>{window.removeEventListener('keydown',key);window.removeEventListener('resize',resize);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);engine.stopRenderLoop();scene.dispose();engine.dispose();};
}
