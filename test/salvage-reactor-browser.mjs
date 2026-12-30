import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:18800';
const base = process.env.APP_ORIGIN || 'http://127.0.0.1:8799';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const sdk = `window.proof={ready:0,expand:0,haptics:0}; window.Telegram={WebApp:{
  initDataUnsafe:{start_param:'riptide-run'},
  ready(){proof.ready++}, expand(){proof.expand++},
  HapticFeedback:{impactOccurred(){proof.haptics++}},
  BackButton:{show(){},hide(){},onClick(fn){proof.back=fn}}
}};`;

async function exercise({ mode, width, height, source, query, full }) {
  const page = await (await fetch(cdp+'/json/new?about:blank', { method:'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen=resolve; ws.onerror=reject; });
  let id=0; const pending=new Map(), errors=[];
  ws.onmessage = ({data}) => {
    const p=JSON.parse(data);
    if (p.id) { pending.get(p.id)?.(p); pending.delete(p.id); }
    if (p.method==='Runtime.exceptionThrown') errors.push(p.params.exceptionDetails.text);
  };
  const send=(method,params={}) => new Promise((resolve,reject)=>{
    pending.set(++id, p => p.error ? reject(new Error(p.error.message)) : resolve(p.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  const ev=async (expression) => {
    const r=await send('Runtime.evaluate',{ expression, returnByValue:true });
    assert.ok(!r.exceptionDetails, JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  async function until(expr, timeout=16000) {
    const end=Date.now()+timeout;
    while (Date.now()<end) { if(await ev(expr)) return; await sleep(55); }
    throw new Error('Timed out: '+expr);
  }
  try {
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:width<600});
    if(width<600) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
    if(mode==='sdk') await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await send('Page.addScriptToEvaluateOnNewDocument',{source});
    await send('Page.navigate',{url:base+query});

    await until("document.body?.dataset.mode==='ready'");
    await ev("document.querySelector('#start').click()");
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowUp'});
    await sleep(600);
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowUp'});
    assert.equal(await ev("document.body.dataset.bank"),'1','Southern cargo auto-banks within dock overlap');
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown'});
    await sleep(600);
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowDown'});
    assert.equal(await ev("document.body.dataset.bank"),'1');
    await ev("document.querySelector('#pause').click()");
    assert.equal(await ev("document.body.dataset.mode"),'paused');
    await ev("document.querySelector('select').value='high';document.querySelector('select').onchange()");
    assert.ok(await ev("[...document.querySelectorAll('[data-key]')].every(b=>b.getBoundingClientRect().bottom<=innerHeight)"),"Movement controls visible");
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await writeFile((process.env.SCREENSHOT_PATH||'.work/riptide')+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    await ev("document.querySelector('#start').click()");
    assert.equal(await ev("document.body.dataset.bank"),'0');
    assert.equal(await ev("document.querySelector('#pause').textContent"),'Pause');
    if(width===390){
      await until("document.body.dataset.mode==='over'",125000);
      assert.match(await ev("document.querySelector('#message').textContent"),/Mission ended/);
      const loss=await send('Page.captureScreenshot',{format:'png'});
      await writeFile('docs/evidence/salvage-reactor/timeout-loss.png',Buffer.from(loss.data,'base64'));
      await ev("document.querySelector('#start').click()");
      assert.equal(await ev("document.body.dataset.mode"),'running');
      console.log('PASS full real-time timeout loss and retry');
    }
    assert.equal(errors.length,0,JSON.stringify(errors));
    console.log('PASS rendered collect/bank/pause/retry/detail',width);
  } finally {ws.close(); await fetch(cdp+'/json/close/'+page.id);}
}
for(const width of [320,390,1440])await exercise({mode:'web',width,height:844,source:'',query:'/salvage-reactor.html'});
