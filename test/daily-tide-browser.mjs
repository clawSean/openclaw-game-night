import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:18800';
const base = process.env.APP_ORIGIN || 'http://127.0.0.1:8799';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const sdk = `navigator.share=async({text})=>window.shared=text;window.proof={ready:0,expand:0,haptics:0}; window.Telegram={WebApp:{
  initDataUnsafe:{start_param:'daily-tide-20261230'},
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
  const actionText = `document.querySelector('#salAction')?.textContent`;
  const click = () => ev(`document.querySelector('#salAction').click()`);
  try {
    await send('Page.enable'); await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:2,mobile:width<600});
    if(width<600) await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
    if(mode==='sdk') await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await send('Page.addScriptToEvaluateOnNewDocument',{source});
    await send('Page.navigate',{url:base+query});
    await until(actionText+`==='Drop capsule'`);
    assert.equal(await ev('document.documentElement.scrollWidth'), width);
    assert.equal(await ev(`document.querySelector('#pageTitle').textContent`),'Daily Tide');
    assert.match(await ev('salStatus.textContent'),/Drop 1/);
    assert.ok(await ev(`document.querySelector('#salAction').getBoundingClientRect().bottom <= innerHeight`), 'controls fit initial viewport');
    if(mode==='sdk') {
      assert.deepEqual(await ev('({ready:proof.ready,expand:proof.expand,reduce:matchMedia("(prefers-reduced-motion: reduce)").matches})'),{ready:1,expand:1,reduce:true});
      const p=await ev(`(()=>{const r=document.querySelector('#salBoard').getBoundingClientRect();return {x:Math.round(r.left+r.width*.75),y:Math.round(r.top+20)};})()`);
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      assert.ok(await ev(`+document.querySelector('#salAim').value > 220`));
    }
    if(mode==='desktop') {
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});
      assert.equal(await ev(`+document.querySelector('#salAim').value`),152);
    }
    const oldBest=+await ev(`document.querySelector('#salBest').textContent`);
    for(let i=0; i<(full?5:1); i++){
      await click();
      if(mode==='sdk' && i===0){
        const p=await ev(`(()=>{const r=document.querySelector('#salLeft').getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)};})()`);
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
        await sleep(280);
        await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
      await until(actionText+`===${JSON.stringify(i===4?'Run it back':'Next drop')}`);
      if(i<4 && full) await click();
    }
    let points=+await ev(`document.querySelector('#salScore').textContent`);
    assert.ok(points>=70);
    if(full){
      assert.ok(await ev('proof.haptics')>=10);
      assert.equal(+await ev(`document.querySelector('#salBest').textContent`),Math.max(points,oldBest));
      await ev("document.querySelector('.salvage > button').click()");
      assert.match(await ev('window.shared'),/startapp=daily-tide-20261230$/);
      if(process.env.SCREENSHOT_PATH) {
        const {data}=await send('Page.captureScreenshot',{format:'png'});
        await writeFile(process.env.SCREENSHOT_PATH,Buffer.from(data,'base64'));
      }
      await click();
      assert.equal(+await ev(`document.querySelector('#salScore').textContent`),0);
      await ev('proof.back()');
      await until(`!document.querySelector('#salBoard') && document.querySelectorAll('#gameGrid .game-card').length===16`);
      await send('Page.navigate',{url:base+'/?game=daily-tide-20261230'});
      await until(actionText+`==='Drop capsule'`);
      assert.equal(+await ev(`document.querySelector('#salBest').textContent`),Math.max(points,oldBest));
    }
    assert.deepEqual(errors,[]);
    return {mode,width,points};
  } finally { ws.close(); await fetch(cdp+'/json/close/'+page.id); }
}
for (const settings of [
  {mode:'sdk',width:390,height:844,source:sdk,query:'/',full:true},
  {mode:'fallback',width:320,height:568,source:'window.Telegram={}',query:'/?tgWebAppStartParam=daily-tide-20261230'},
  {mode:'desktop',width:1440,height:900,source:'window.Telegram={}',query:'/?game=daily-tide-20261230'}
]) console.log(await exercise(settings));
