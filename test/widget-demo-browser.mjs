import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const cdpOrigin = process.env.CDP_ORIGIN || 'http://127.0.0.1:18800';
const appOrigin = process.env.APP_ORIGIN || 'http://127.0.0.1:8799';
const screenshotPath = process.env.SCREENSHOT_PATH || '/tmp/clawcade-widget-demo.png';
const page = await (await fetch(`${cdpOrigin}/json/new?${encodeURIComponent(`${appOrigin}/?game=widget-demo`)}`, { method: 'PUT' })).json();
assert.ok(page?.webSocketDebuggerUrl, 'create a fresh Mini App demo CDP page');

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve) => { socket.onopen = resolve; });
let nextId = 0;
const pending = new Map();
const browserErrors = [];
socket.onmessage = (message) => {
  const payload = JSON.parse(message.data);
  if (payload.id) {
    pending.get(payload.id)?.(payload);
    pending.delete(payload.id);
  } else if (payload.method === 'Runtime.exceptionThrown') {
    browserErrors.push(payload.params.exceptionDetails.text);
  } else if (payload.method === 'Runtime.consoleAPICalled' && payload.params.type === 'error') {
    browserErrors.push(payload.params.args.map((argument) => argument.value || argument.description).join(' '));
  }
};

function send(method, params = {}) {
  return new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });
}
async function evaluate(expression) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (response.result.exceptionDetails) throw new Error(response.result.exceptionDetails.text);
  return response.result.result.value;
}
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `
  window.__telegramProof = { ready: 0, expand: 0, haptics: [], mainText: '', mainVisible: false };
  window.Telegram = { WebApp: {
    initDataUnsafe: { start_param: 'widget-demo' },
    ready() { window.__telegramProof.ready += 1; },
    expand() { window.__telegramProof.expand += 1; },
    HapticFeedback: { impactOccurred(kind) { window.__telegramProof.haptics.push(kind); } },
    BackButton: { show() {}, hide() {}, onClick() {} },
    MainButton: {
      setText(text) { window.__telegramProof.mainText = text; },
      show() { window.__telegramProof.mainVisible = true; },
      hide() { window.__telegramProof.mainVisible = false; },
      onClick(handler) { this.handler = handler; },
      offClick() { this.handler = null; },
    },
  } };
` });
await send('Page.navigate', { url: appOrigin });
for (let attempt = 0; attempt < 60 && !(await evaluate(`Boolean(document.querySelector('.widget-demo'))`)); attempt += 1) await sleep(50);

assert.equal(await evaluate(`Boolean(document.querySelector('.widget-demo'))`), true, 'demo renders');
assert.deepEqual(await evaluate(`({ready:window.__telegramProof.ready,expand:window.__telegramProof.expand})`), { ready: 1, expand: 1 }, 'Telegram startup hooks run');
assert.equal(await evaluate('document.documentElement.scrollWidth'), 390, 'demo does not overflow a 390px phone viewport');
assert.deepEqual(await evaluate(`[...document.querySelectorAll('button:not(:disabled)')].filter(button => !(button.innerText || button.getAttribute('aria-label') || '').trim()).length`), 0, 'every enabled button has a name');

await evaluate(`document.querySelector('[data-mode="Play"]').click()`);
assert.equal(await evaluate(`document.querySelector('#modeOutput').textContent`), 'Play');
await evaluate(`const input=document.querySelector('#powerSlider');input.value='87';input.dispatchEvent(new Event('input',{bubbles:true}))`);
assert.equal(await evaluate(`document.querySelector('#powerOutput').textContent`), '87%');
await evaluate(`document.querySelector('#hapticToggle').click()`);
assert.equal(await evaluate(`document.querySelector('#proofCount').textContent`), '3 / 3');
assert.equal(await evaluate(`document.querySelector('#proofBar').style.width`), '100%');
assert.deepEqual(await evaluate(`({text:window.__telegramProof.mainText,visible:window.__telegramProof.mainVisible})`), { text: 'DEMO COMPLETE  ✓', visible: true }, 'Telegram Main Button activates at completion');
await evaluate(`document.querySelector('#contrastToggle').click()`);
assert.equal(await evaluate(`document.querySelector('.widget-demo').classList.contains('high-contrast')`), true);
await evaluate(`document.querySelector('#lobsterLaunch').click()`);
assert.match(await evaluate(`document.querySelector('#launchStatus').textContent`), /Lobster deployed/);
assert.deepEqual(browserErrors, []);

const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, fromSurface: true });
await writeFile(screenshotPath, Buffer.from(screenshot.result.data, 'base64'));
console.log(JSON.stringify({ ok: true, screenshotPath, viewport: '390x844', proof: '3 / 3', browserErrors }));
socket.close();
await fetch(`${cdpOrigin}/json/close/${page.id}`);
