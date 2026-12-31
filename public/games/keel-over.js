// Coordinates in deck space: x right, z toward camera, y up.
const colors = ['#ff876b','#62e9f0','#ffda62','#ceacff'];
const cells = Array.from({length:25},(_,i)=>({x:i%5-2,z:Math.floor(i/5)-2}));
const letter = ({x,z}) => 'ABCDE'[x+2]+(z+3);
const same = (a,b) => a.x===b.x && a.z===b.z;
const inside = c => Math.max(Math.abs(c.x),Math.abs(c.z))<=2;
const rounds = 5;
export function tilt(cargo, cell, player) {
  if (!inside(cell) || cargo.some(c=>same(c,cell))) return null;
  const before = [...cargo,{...cell,player}];
  let x=0,z=0;
  for(const c of cargo){x+=c.x;z+=c.z;}
  // Ballast damps existing load; the next captain can always countersteer.
  x=Math.max(-2,Math.min(2,x))+cell.x;
  z=Math.max(-2,Math.min(2,z))+cell.z;
  const dx = Math.abs(x)>=3 ? Math.sign(x) : 0;
  const dz = Math.abs(z)>=3 ? Math.sign(z) : 0;
  const moved = before.map(c=>({...c,x:c.x+dx,z:c.z+dz}));
  return {before,x,z,dx,dz,after:moved.filter(inside),lost:moved.filter(c=>!inside(c))};
}
export function captain(cargo,player) {
  let top=-Infinity, choice;
  for(const cell of cells){
    const t=tilt(cargo,cell,player);
    if(!t) continue;
    const score=t.lost.reduce((s,c)=>s+(c.player===player?-9:6),0)
      +t.after.reduce((s,c)=>s+(c.player===player?-.26:.12)*(Math.abs(c.x)+Math.abs(c.z)),0);
    if(score>top){top=score;choice=cell;}
  }
  return choice;
}

function camera(rx,rz) {
  const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(rz),d=Math.sin(rz);
  return (x,z,y=0)=>{
    const X=x*a+y*b, Y=(y*a-x*b)*c-z*d, Z=z*c+(y*a-x*b)*d;
    const scale=625/(13-.63*Y-.777*Z);
    return [180+scale*X,145+scale*(.777*Z-.63*Y)];
  };
}
function render(ctx,board,project,selected,preview,owner,progress=0) {
  const poly=(points,fill,stroke)=>{
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.6;ctx.stroke();}
  };
  const label=(s,[x,y],color,size=12)=>{
    ctx.fillStyle=color;ctx.font='900 '+size+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s,x,y);
  };
  const sea=ctx.createLinearGradient(0,0,0,310);
  sea.addColorStop(0,'#17336a');sea.addColorStop(.55,'#0b8093');sea.addColorStop(1,'#064058');
  ctx.fillStyle=sea;ctx.fillRect(0,0,360,310);
  for(let i=0;i<91;i++){
    const x=i*83%366,y=i*i*29%310;
    ctx.strokeStyle=i%4?'#7bffe538':'#c5fffc75';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+6,y+4,x+12,y);ctx.stroke();
  }
  ctx.fillStyle='#031c38aa';ctx.beginPath();ctx.ellipse(180,181,148,106,0,0,7);ctx.fill();
  function box(x,z,w,h,base,top,edge,stroke){
    const face=y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>project(x+i*w,z+j*w,y));
    const low=face(base),high=face(base+h);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      poly([low[i],low[j],high[j],high[i]],edge,'#112737');
    }
    poly(high,top,stroke);
  }
  box(0,0,2.55,.32,-.34,'#532b32','#693337','#ffd783');
  for(const cell of cells) {
    const {x,z}=cell, focus=selected && same(cell,selected);
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>project(x+i*.477,z+j*.477));
    poly(corners,focus?colors[owner]:x===0&&z===0?'#ffd995':(x+z)%2?'#ce8053':'#e39c65',focus?'white':'#ffcb85');
    if(x===0&&z===0) label('✦',project(0,0),'#995231',22);
    if(z===-2) label('ABCDE'[x+2],project(x,-2.87),'#fff');
    if(x===-2) label(z+3,project(-2.83,z),'#fff');
  }
  if(progress>0 && preview?.lost.length){
    for(const {x,z} of preview.lost){
      const [u,v]=project(x,z);
      for(let i=0;i<11;i++){
        ctx.fillStyle='#defbff';
        ctx.beginPath();ctx.arc(u+Math.cos(i*2.4)*25*progress,v-Math.sin(progress*Math.PI)*(12+i*3),3*(1-progress),0,7);ctx.fill();
      }
    }
  }
  const list=selected?[...board,{...selected,player:owner,ghost:true}]:board.slice();
  list.sort((u,v)=>u.z-v.z||Math.abs(v.x)-Math.abs(u.x));
  for(const item of list){
    const x=item.x+(preview?.dx||0)*progress,z=item.z+(preview?.dz||0)*progress;
    const doomed=preview && !inside({x:item.x+preview.dx,z:item.z+preview.dz});
    ctx.globalAlpha=item.ghost ? .78 : doomed ? 1-progress : 1;
    box(x,z,.383,.56,0,colors[item.player],['#a83941','#147293','#aa6330','#664e95'][item.player],doomed?'#fc2355':'#fff9df');
    label(item.ghost?'+'+(item.player+1):item.player+1,project(x,z,.56),'#112137',17);
    if(doomed) label('×',project(x+.29,z-.22,.68),'#ab003b',20);
    ctx.globalAlpha=1;
  }
  if(selected && !progress){
    const {dx,dz,x,z}=preview;
    ctx.fillStyle='#102535';ctx.fillRect(60,3,240,23);
    label('Pull '+(x<0?'←':'→')+Math.abs(x)+'  '+(z<0?'↑':'↓')+Math.abs(z)+'   ·   slide at 3',[180,15],'#ffdf97',14);
    if(dx||dz) for(const item of list){
      const dest={x:item.x+dx,z:item.z+dz};
      const [a,b]=project(item.x,item.z,.56),[u,v]=project(dest.x,dest.z,.56);
      ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(v-b,u-a));
      const len=Math.min(38,Math.hypot(u-a,v-b)*.78);
      poly([[8,-2],[len-8,-2],[len-8,-6],[len,0],[len-8,6],[len-8,2],[8,2]],inside(dest)?'#fff5b0':'#ff4460','#102535');
      ctx.restore();
    }
  }
}

export function mountKeel({mount,vibrate,beep}){
  mount.innerHTML=`<section class="keel" aria-label="Keel Over">
  <style>
  .keel{max-width:430px;margin:auto;display:grid;gap:9px;color:#e0ffff}
  .keel canvas{display:block;width:min(100%,55svh);justify-self:center;border-radius:18px;touch-action:manipulation}
  .keel button{background:#173947;color:#f5ffff;border:1px solid #518191;border-radius:12px;min-height:46px;font:700 1rem system-ui;touch-action:manipulation}
  .keel button:disabled{opacity:.64}
  .keel button:not(:disabled):active{transform:scale(.97)}
  .keel #koPlay{background:#ffcf74;color:#182336}
  .keel nav,.keel header{display:flex;gap:6px;justify-content:center}
  .keel nav button,.keel header b{flex:1}
  .keel header b{padding:8px 2px;text-align:center;border-radius:10px;font-size:.96rem}
  .keel output{min-height:2.7em;line-height:1.35;font-weight:700}
  .keel p{margin:0;font:500 .85rem/1.45 system-ui;color:#bbd5de}
  .keel [hidden]{display:none}
  </style>
  <header></header>
  <canvas width="720" height="620" tabindex="0" aria-label="Raft: use arrow keys to select and Enter to load"></canvas>
  <output role="status"></output>
  <nav><button>Solo</button><button>2 crew</button><button>3 crew</button><button>4 crew</button></nav>
  <button id="koPlay" hidden>Load crate</button>
  <button id="koMenu" hidden>Change crew</button>
  <p>Keep the most crates after 5 rounds. Old cargo pulls up to 2 per axis. Your crate adds 1 per square from center. At 3, <b>all crates slide</b> one square, even diagonally. × goes overboard.</p>
  </section>`;
  const $=sel=>mount.querySelector(sel);
  const canvas=$('canvas'),ctx=canvas.getContext('2d'),play=$('#koPlay'),menu=$('#koMenu'),info=$('output');
  ctx.scale(2,2);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let lastSpill='',cargo=[],seats=2,solo=false,lead=0,turn=0,spills=0,phase='lobby',choice,preview,animation,timer;
  const player=()=> (lead+turn)%seats;
  const name=p=>solo?(p?'Skipper':'You'):'P'+(p+1);
  const counts=()=>Array.from({length:seats},(_,i)=>cargo.filter(c=>c.player===i).length);
  function scores(){
    $('header').innerHTML=counts().map((n,p)=>'<b style="color:'+colors[p]+';background:#102639;border:2px solid '+(phase!=='end'&&player()===p?colors[p]:'transparent')+'">'+name(p)+' · '+n+'</b>').join('');
  }
  function show(){
    const p=player();
    scores();
    render(ctx,cargo,camera(0,0),choice,preview,p);
    if(phase==='end'){
      const all=counts(),high=Math.max(...all),winners=all.flatMap((n,i)=>n===high?[name(i)]:[]);
      info.textContent=(winners.length===1?'Winner: ':'Tie: ')+winners.join(' + ')+' · '+high+' aboard · '+spills+' overboard';
      play.textContent='Rematch · '+name((lead+1)%seats)+' first';play.disabled=false;menu.hidden=false;return;
    }
    if(!choice){
      info.textContent='Round '+(1+Math.floor(turn/seats))+'/5 · '+name(p)+(phase==='bot'?' is thinking…':lastSpill?' · '+lastSpill+' — tap an empty square.':' — tap an empty square to preview.');
      play.textContent='Choose a square';play.disabled=true;return;
    }
    const {x,z,dx,dz,lost}=preview;
    const dir=(dz<0?'↑':dz>0?'↓':'')+(dx<0?'←':dx>0?'→':'');
    info.textContent=name(p)+' · '+letter(choice)+' · Pull '+((x?(x<0?'←':'→')+Math.abs(x):'')+(z?(z<0?'↑':'↓')+Math.abs(z):'')||'0')+' · '+
      (dir?'Slide '+dir+' · '+(lost.length?'Lose: '+lost.map(c=>name(c.player)).join(', '):'All safe'):'Balanced · no slide');
    play.textContent='Load '+letter(choice);play.disabled=phase!=='pick';
  }
  function begin(){
    choice=preview=null;
    phase=turn===seats*rounds?'end':solo&&player()===1?'bot':'pick';
    show();
    if(phase==='bot') timer=setTimeout(()=>{
      choose(captain(cargo,1));timer=setTimeout(commit,750);
    },400);
  }
  function choose(cell){
    const result=tilt(cargo,cell,player());
    if(!result)return;
    preview=result;choice=cell;show();
  }
  function commit(){
    if(!preview||!['pick','bot'].includes(phase))return;
    phase='slide';play.disabled=true;
    vibrate('light');beep(360);
    const start=performance.now(),move=preview;
    function frame(now){
      const t=reduced.matches?1:Math.min(1,(now-start)/730);
      const lean=Math.sin(t*Math.PI)*.18;
      render(ctx,move.before,camera(move.dx*lean,move.dz*lean),null,move,player(),Math.max(0,Math.min(1,(t-.22)*1.8)));
      if(t<1){animation=requestAnimationFrame(frame);return;}
      lastSpill=move.lost.length?'Overboard: '+move.lost.map(c=>name(c.player)).join(', '):'';
      spills+=move.lost.length;cargo=move.after;turn++;
      if(move.lost.length){beep(130,.2);vibrate('heavy');}
      begin();
    }
    animation=requestAnimationFrame(frame);
  }
  function start(n,first){
    solo=n===1;seats=Math.max(2,n);lead=first;turn=spills=0;cargo=[];lastSpill='';
    $('nav').hidden=menu.hidden=true;play.hidden=false;begin();
  }
  function lobby(){
    phase='lobby';play.hidden=menu.hidden=true;$('nav').hidden=false;$('header').textContent='PASS & PLAY   /   FIVE ROUNDS';
    info.textContent='Rock the raft. Spill their cargo, save yours. Pick solo or share one phone.';
    render(ctx,[{x:-2,z:1,player:0},{x:-1,z:0,player:1},{x:1,z:-1,player:2},{x:2,z:0,player:3}],camera(.13,.08),null,null,0);
  }
  mount.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>start(i+1,0));
  menu.onclick=lobby;
  play.onclick=()=>{if(phase==='end') start(solo?1:seats,(lead+1)%seats);else if(phase==='pick') commit();};
  canvas.onclick=e=>{
    if(phase!=='pick')return;
    const r=canvas.getBoundingClientRect(),u=(e.clientX-r.left)*360/r.width,v=(e.clientY-r.top)*310/r.height;
    const z=(v-145)*13/(625*.777+(v-145)*.777);
    const x=(u-180)*(13-.777*z)/625;
    choose({x:Math.round(x),z:Math.round(z)});
  };
  canvas.onkeydown=e=>{
    if(phase!=='pick')return;
    if(e.key==='Enter'&&!e.repeat){commit();return;}
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(!dir)return;
    e.preventDefault();
    const i=choice?cells.findIndex(c=>same(c,choice)):12;
    if(choice){
      for(let k=1;k<5;k++){
        const cell={x:(choice.x+7+k*dir[0])%5-2,z:(choice.z+7+k*dir[1])%5-2};
        if(!cargo.some(c=>same(c,cell))){choose(cell);return;}
      }
    }
    const step=dir[0]+5*dir[1];
    for(let k=choice?1:0;k<=25;k++){
      const cell=cells[(i+k*step+125)%25];
      if(!cargo.some(c=>same(c,cell))){choose(cell);return;}
    }
  };
  lobby();
  return ()=>{cancelAnimationFrame(animation);clearTimeout(timer);};
}
