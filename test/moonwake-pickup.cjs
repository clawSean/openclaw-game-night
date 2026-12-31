// Requires Playwright with WebKit & Chromium; coordinates from visible first-flight frames.
// No game internals, synthetic clocks or state. Only visible HUD text is asserted.
const {chromium, webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=(process.env.APP_ORIGIN||'http://127.0.0.1:19382')+'/moonwake.html';

async function flight(engine,desktop,drag){
  const browser=await engine.launch();
  try{
    const page=await browser.newPage({
      viewport:desktop?{width:1280,height:850}:{width:390,height:844},
      deviceScaleFactor:desktop?1:3,isMobile:!desktop,hasTouch:!desktop
    });
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.locator('#start:enabled')[desktop?'click':'tap']();
    await page.waitForTimeout(300);
    const input=desktop?page.mouse.click.bind(page.mouse):page.touchscreen.tap.bind(page.touchscreen);
    const hud=async id=>page.locator('#'+id).innerText();
    if(drag){
      const cdp=await page.context().newCDPSession(page);
      const send=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      await send('touchStart',[{x:190,y:490}]);
      await send('touchMove',[{x:190,y:400}]);
      await page.waitForTimeout(690);
      await send('touchEnd',[]);
      await page.waitForTimeout(120);
      assert.match(await hud('bag'),/^[12] \/ 4$/);
    }else{
      await input(...(desktop?[472,576]:[115,416]));
      await page.waitForTimeout(1200);
      assert.equal(await hud('bag'),'1 / 4');
      assert.equal(await hud('bank'),'0 / 24');
      await input(...(desktop?[622,710]:[195,500]));
      await page.waitForTimeout(1450);
      assert.equal(await hud('bag'),'0 / 4');
      assert.equal(await hud('bank'),'1 / 24');
      assert.equal(await hud('score'),'100 POINTS');
    }
    console.log('PASS',engine.name(),drag?'wing contact':desktop?'click':'tap');
  }finally{await browser.close()}
}
(async()=>{
  await flight(chromium,false,true);
  await flight(webkit,false,false);
  await flight(webkit,true,false);
})();
