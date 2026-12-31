// PLAYWRIGHT_CORE may point to a local playwright-core/index.mjs.
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium,webkit}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const root='.work/overnight-daily';
await mkdir(root,{recursive:true});
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  try{
    const file=await readFile('public'+(path==='/'?'/index.html':path));
    res.writeHead(200,{'Content-Type':path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'});
    res.end(file);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
try{
  for(const [engine,width,height,label] of [[chromium,1280,900,'desktop'],[webkit,390,844,'phone'],[chromium,320,568,'small'],[webkit,844,390,'wide']]){
    const touch=label!=='desktop';
    const browser=await engine.launch({executablePath:process.env[engine===chromium?'CHROMIUM_BIN':'WEBKIT_BIN']});
    try{
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
      page.setDefaultTimeout(4000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      await page.goto(base+'/?game=daily-tide-20261230');
      const board=page.locator('.dt');
      const note=board.locator('.note');
      const hit=async loc=>touch?loc.tap():loc.click();
      const button=name=>hit(board.getByRole('button',{name,exact:true}));
      const tile=n=>hit(board.locator('[data-tile="'+n+'"]'));
      const shot=phase=>page.screenshot({path:root+'/'+label+'-'+phase+'.png'});
      await board.waitFor();
      await shot('start');
      const nav=await board.locator("nav").boundingBox();assert.ok(nav.y+nav.height<=height,JSON.stringify(nav));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await tile(31);await button('Wait −1');await tile(32);
      assert.match(await note.textContent(),/Gate closed/);
      await button('Undo');await button('Undo');
      assert.match(await board.locator('.stats').textContent(),/Fuel 19/);
      for(let i=0;i<19;i++)await button('Wait −1');
      assert.match(await note.textContent(),/Out of fuel/);
      await shot('lost');
      await button('Replay');
      for(const n of [31,25,19,18,12,6,7,8,9,'wait',15,21,22,16,10,11,5]){
        if(n==='wait'){await shot('gate');await button('Wait −1');}
        else await tile(n);
      }
      assert.match(await note.textContent(),/Perfect rescue! 1420 pts/);
      await shot('won');
      await button('Replay');
      await page.reload();
      assert.match(await board.locator('header').textContent(),/Best 1420/);
      assert.equal(await board.locator('[aria-label="A6 boat"]').count(),1);
      assert.deepEqual(errors,[]);
      console.log(label,'passed');
    }finally{await browser.close();}
  }
}finally{server.close();}
