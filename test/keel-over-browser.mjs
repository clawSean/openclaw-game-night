import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
const cdp = process.env.CDP_ORIGIN || 'http://127.0.0.1:18800';
const base = process.env.APP_ORIGIN || 'http://127.0.0.1:8799';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sdk = `window.proof={ready:0,expand:0,haptics:0}; window.Telegram={WebApp:{
  initDataUnsafe:{start_param:'keel-over'},
  ready(){proof.ready++}, expand(){proof.expand++},
  HapticFeedback:{impactOccurred(){proof.haptics++}},
  BackButton:{show(){},hide(){},onClick(fn){proof.back=fn}}
}};`;

async function exercise({ mode, width, height, source, query, full }) {
  const page = await (await fetch(cdp + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map(),
    errors = [];
  ws.onmessage = ({ data }) => {
    const p = JSON.parse(data);
    if (p.id) {
      pending.get(p.id)?.(p);
      pending.delete(p.id);
    }
    if (p.method === 'Runtime.exceptionThrown') errors.push(p.params.exceptionDetails.text);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, (p) => (p.error ? reject(new Error(p.error.message)) : resolve(p.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const ev = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    assert.ok(!r.exceptionDetails, JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  async function until(expr, timeout = 16000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      if (await ev(expr)) return;
      await sleep(55);
    }
    throw new Error('Timed out: ' + expr);
  }
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 2,
      mobile: width < 600,
    });
    if (width < 600) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    if (mode === 'sdk')
      await send('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
    await send('Page.addScriptToEvaluateOnNewDocument', { source });
    await send('Page.navigate', { url: base + query });

    await until("document.querySelector('.keel nav')");
    assert.equal(await ev('document.documentElement.scrollWidth'), width);
    const count = mode === 'sdk' ? 4 : 1;
    const shot = async (name) => {
      if (!process.env.SCREENSHOT_PATH) return;
      const { data } = await send('Page.captureScreenshot', { format: 'png' });
      await writeFile(
        process.env.SCREENSHOT_PATH + '-' + width + '-' + name + '.png',
        Buffer.from(data, 'base64'),
      );
    };
    const output = "document.querySelector('.keel output').textContent";
    const click = async (sel, x = 0.5, y = 0.5) => {
      const point = await ev(
        `(()=>{const el=document.querySelector('${sel}');el.scrollIntoView({block:'nearest',behavior:'instant'});const r=el.getBoundingClientRect();return {x:r.left+r.width*${x},y:r.top+r.height*${y}}})()`,
      );
      assert.ok(point.x >= 0 && point.x < width && point.y >= 0 && point.y < height, JSON.stringify(point));
      if (width < 600) {
        await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        for (const type of ['mousePressed', 'mouseReleased'])
          await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 });
      }
    };
    await shot('lobby');
    await click('.keel nav button:nth-child(' + count + ')');
    const seats = Math.max(2, count);
    let spill = false;
    for (let leg = 0; leg < 3; leg++) {
      const stock = Array.from({ length: seats }, () => ({ iron: 2, bolt: 1 }));
      let board = [];
      for (let i = 0; i < seats * 6; i++) {
        const round = Math.floor(i / seats),
          sea = forecast(leg, round),
          player = (i + leg + round) % seats;
        let c = captain(board, player, sea, stock[player], round);
        if (mode === 'fallback' && !player) {
          const cells = Array.from({ length: 25 }, (_, i) => ({ x: (i % 5) - 2, z: Math.floor(i / 5) - 2 }));
          c = cells
            .sort((a, b) => a.x * a.x + a.z * a.z - b.x * b.x - b.z * b.z)
            .find((pos) => tilt(board, pos, player, sea));
        }
        const move = tilt(board, c, player, sea);
        board = move.after;
        if (c.kind) stock[player][c.kind]--;
        if (count === 1 && player === 1) continue;
        await until(output + ".includes('tap an empty')");
        if (c.kind) await click('.keel .hold button:nth-child(' + (c.kind === 'iron' ? 2 : 3) + ')');
        const [u, v] = camera(0.13, 0.08)(c.x, c.z);
        await click('.keel canvas', u / 360, v / 310);
        const square = 'ABCDE'[c.x + 2] + (c.z + 3);
        await until('koPlay.textContent.endsWith("at ' + square + '")&&!koPlay.disabled', 2000);
        console.log(width, leg, i, await ev(output));
        if (i === 0 || i === 5) await shot('port' + leg + '-' + i);
        if (!spill && move.lost.length) await shot('spill-preview');
        await click('#koPlay');
        if (!spill && move.lost.length) {
          spill = true;
          if (mode !== 'sdk') {
            await sleep(425);
            await shot('lean');
            await sleep(270);
            await shot('splash');
          }
        }
      }
      if (leg < 2) {
        await until('koPlay.textContent.startsWith("Sail")');
        await shot('dock' + leg);
        await click('#koPlay');
      }
    }
    await until('koPlay.textContent.startsWith("Rematch")');
    const result = await ev(output);
    if (mode !== 'sdk')
      assert.ok(result.startsWith(mode === 'desktop' ? 'Winner: You' : 'Winner: Skipper'), result);
    await shot('result');
    await click('#koPlay');
    await until("document.querySelector('.keel .route').textContent.includes('R1/6')");
    await shot('replay');
    if (mode === 'sdk') {
      assert.match(await ev(output), /P2/);
      await ev("document.querySelector('.keel canvas').focus()");
      for (const type of ['keyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight' });
      await until('!koPlay.disabled');
      await ev('proof.back()');
      await shot('back');
      console.log(
        await ev(
          "[!!document.querySelector('.keel'),document.querySelectorAll('#gameGrid .game-card').length]",
        ),
      );
      await until(
        "!document.querySelector('.keel') && document.querySelector('#gameGrid').getBoundingClientRect().height>0",
      );
      const cards = await ev("[...document.querySelectorAll('#gameGrid .game-card')].map(b=>b.dataset.game)");
      const additions = ['moonwake', 'pearl-strike', 'riptide-run'];
      for (const id of additions) assert.ok(cards.includes(id));
      assert.equal(new Set(cards.filter((id) => !additions.includes(id))).size, 16);
    }
    assert.deepEqual(errors, []);
    return { mode, width, count, result };
  } finally {
    ws.close();
    await fetch(cdp + '/json/close/' + page.id);
  }
}
import { camera, captain, forecast, tilt } from '../public/games/keel-over.js';
for (const settings of [
  { mode: 'sdk', width: 390, height: 844, source: sdk, query: '/' },
  {
    mode: 'fallback',
    width: 320,
    height: 568,
    source: 'window.Telegram={}',
    query: '/?tgWebAppStartParam=keel-over',
  },
  { mode: 'desktop', width: 1440, height: 900, source: 'window.Telegram={}', query: '/?game=keel-over' },
])
  if (!process.env.MODE || process.env.MODE === settings.mode) console.log(await exercise(settings));
