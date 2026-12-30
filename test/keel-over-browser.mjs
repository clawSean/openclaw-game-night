import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:18800';
const base = process.env.APP_ORIGIN || 'http://127.0.0.1:8799';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const sdk = `window.proof={ready:0,expand:0,haptics:0}; window.Telegram={WebApp:{
  initDataUnsafe:{start_param:'keel-over'},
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

    await until("document.querySelector('.keel nav')");
    assert.equal(await ev('document.documentElement.scrollWidth'),width);
    const count=mode==='sdk'?4:mode==='desktop'?2:1;
    await ev("document.querySelectorAll('.keel nav button')["+(count-1)+"].click()");
    const shot=async name=>{
      if(!process.env.SCREENSHOT_PATH)return;
      const {data}=await send('Page.captureScreenshot',{format:'png'});
      await writeFile(process.env.SCREENSHOT_PATH+'-'+name+'.png',Buffer.from(data,'base64'));
    };
    const output="document.querySelector('.keel output').textContent";
    for(let i=0;i<count*5;i++){
      await until(output+".includes('tap an empty')");
      if(i===0 && mode==='sdk'){
        const p=await ev("(()=>{let r=document.querySelector('.keel canvas').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height*145/310}})()");
        await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]});
        await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await until(output+".includes('C3')");
      } else {
        await ev("document.querySelector('.keel canvas').focus()");
        await send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowRight',code:'ArrowRight'});
        await send('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowRight',code:'ArrowRight'});
      }
      assert.equal(await ev('koPlay.disabled'),false);
      if(i===3)await shot(width);
      await ev('koPlay.click()');
    }
    await until('koPlay.textContent.startsWith("Rematch")');
    const result=await ev(output);
    await ev('koPlay.click()');
    await until(output+".includes('Round 1')");
    if(mode==='sdk') {
      assert.match(await ev(output),/P2/);
      await ev('proof.back()');
      await until("!document.querySelector('.keel') && document.querySelectorAll('#gameGrid .game-card').length===16");
    }
    assert.deepEqual(errors,[]);
    return {mode,width,count,result};
  } finally { ws.close(); await fetch(cdp+'/json/close/'+page.id); }
}
for (const settings of [
  {mode:'sdk',width:390,height:844,source:sdk,query:'/',full:true},
  {mode:'fallback',width:320,height:568,source:'window.Telegram={}',query:'/?tgWebAppStartParam=keel-over'},
  {mode:'desktop',width:1440,height:900,source:'window.Telegram={}',query:'/?game=keel-over'}
]) console.log(await exercise(settings));
