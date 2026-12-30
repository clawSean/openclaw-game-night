import { PEGS, createCapsule, stepCapsule, mountSalvage } from './tidal-salvage.js';

export function course(id, today = new Date().toISOString().slice(0,10)) {
  const stamp = id.slice(11);
  const iso = stamp.slice(0,4)+'-'+stamp.slice(4,6)+'-'+stamp.slice(6);
  const date = /^20\d{6}$/.test(stamp) && Number.isFinite(Date.parse(iso)) &&
    new Date(iso).toISOString().startsWith(iso) ? iso : today;
  let seed = Date.parse(date) / 86400000;
  function pick(n) {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return Math.floor(seed / 4294967296 * n);
  }
  const bag = [0,1,2,3,4];
  const bays = Array.from({length:5}, () => bag.splice(pick(bag.length),1)[0]);
  const stars = bays.map(bay => {
    const near = PEGS.flatMap(([x],i) => Math.abs(x - (bay*64+32)) < 85 ? [i] : []);
    return near[pick(near.length)];
  });
  return { date, bays, stars, key:'daily-tide-'+date.replaceAll('-','') };
}

export function challenge(run, score, results) {
  return 'Daily Tide · '+run.date+' · '+score+' pts\n'+results.join('')+
    '\nCan you beat my five drops? https://t.me/crustaSean_bot/clawfour?startapp='+run.key;
}

export function mountDaily({id,...props}) {
  const run = course(id);
  return mountSalvage({...props, daily:run, paint, challenge});
}

// Draw the forecast with the same fixed steps as the real launch.
function paint(ctx, ball, star, phase, target, circle, text) {
  ctx.save();
  const sea = ctx.createLinearGradient(0,0,0,315);
  sea.addColorStop(0,'#107f90'); sea.addColorStop(.48,'#074763'); sea.addColorStop(1,'#101538');
  ctx.fillStyle=sea; ctx.fillRect(0,0,320,315);
  for(let i=0;i<6;i++){
    ctx.fillStyle='#82ffec10'; ctx.beginPath();
    const x=i*76;
    ctx.moveTo(x,0);ctx.lineTo(x+30,0);ctx.lineTo(x-80,300);ctx.lineTo(x-160,300);ctx.fill();
  }
  for(let i=1;i<55;i++) circle(i*73%319,i*i*47%310,1+i%3,'#b8fff40e','#abffee30');
  // Branching fan corals along both edges.
  function branch(x,y,length,angle,n) {
    const a=x+length*Math.sin(angle), b=y-length*Math.cos(angle);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=n>2?'#743966':'#f57884';ctx.lineWidth=n;ctx.stroke();
    if(n>1) for(const d of [-.49,.35]) branch(a,b,length*.72,angle+d,n-1);
  }
  ctx.lineCap='round';
  branch(0,318,31,.23,5);branch(316,318,24,-.32,5);
  ctx.lineWidth=1;
  ctx.fillStyle='#ffca5433';ctx.fillRect(target*64,278,64,37);
  if(phase==='aim'){
    const ghost=createCapsule(ball.x);
    for(let i=0;i<135;i++){
      stepCapsule(ghost,0);
      if(i%8===0) circle(ghost.x,ghost.y,1.8,'rgba(255,255,255,'+(1-i/155)+')');
    }
  }
  PEGS.forEach(([x,y,r],i)=>{
    const lit=ball.hits.has(i), prize=i===star;
    const edge=lit?'#ffcf73':prize?'#ff96dc':'#63eced';
    ctx.shadowBlur=prize?16:6;ctx.shadowColor=edge;
    circle(x,y,r,lit?'#be572b':prize?'#a42376':'#165578',edge);
    ctx.shadowBlur=0;
    if(prize) text('★',x,y+5,'#fffbee','bold 15px system-ui');
    else {
      circle(x,y,r-4,lit?'#ffa546':'#238ead');
      circle(x-3,y-3,2.4,'#dffffc');
    }
  });
  ctx.restore();
}
