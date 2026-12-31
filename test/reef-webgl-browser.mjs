import { camera } from '../src/reef-gl.js';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const out = process.env.SCREENSHOT_PATH || '.work/play';
await mkdir(out, { recursive: true });
try {
  for (const width of [390, 1280, 320]) {
    const touch = width < 600,
      height = width === 320 ? 640 : 844;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: touch,
      hasTouch: touch,
      reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    });
    const errors = [];
    p.setDefaultTimeout(10000);
    p.on('pageerror', (e) => {
      console.error(e);
      errors.push(e.message);
    });
    await p.route('**/*', (r) => {
      const u = new URL(r.request().url());
      if (u.hostname !== 'bay.test') return r.abort();
      return r
        .fulfill({
          path: resolve(
            'public',
            u.pathname === '/' ? 'index.html' : u.pathname.slice(1),
          ),
        })
        .catch(() => r.abort());
    });
    await p.goto('https://bay.test/?game=riptide-run');
    const canvas = p.locator('.riptide canvas'),
      shot = (tag) =>
        p.screenshot({ path: out + '/' + width + '-' + tag + '.png' });
    await canvas.waitFor();
    await p.locator('[data-render="1"]').waitFor();
    const stage = p.locator('#gameMount>div');
    const read = async () =>
      console.log(
        width,
        (await p.locator('.riptide header').innerText()).replaceAll('\n', ' '),
        await p.locator('.riptide output').innerText(),
      );
    const button = (sel) =>
      p.locator('[data-' + sel + ']')[touch ? 'tap' : 'click']();
    const rect = await canvas.boundingBox(),
      go = await p.locator('[data-start]').boundingBox();
    assert.ok(go.y + go.height <= height);
    assert.deepEqual(
      await p
        .locator('html')
        .evaluate((el) => [el.scrollWidth, el.scrollHeight]),
      [width, height],
    );
    const cam = camera(rect.width, rect.height);
    const aim = async ([x, y, k = 'skim']) => {
      const [u, v] = cam.project([x, y]);
      console.log(width, k, u, v);
      await button(k);
      await canvas[touch ? 'tap' : 'click']({ position: { x: u, y: v } });
    };
    const fire = async (tag) => {
      await button('start');
      await p.locator('#gameMount>div[data-mode=running]').waitFor();
      if (tag) {
        await p.waitForTimeout(465);
        await shot(tag);
      }
      await p.locator('#gameMount>div:not([data-mode=running])').waitFor();
      await read();
    };
    await shot('start');
    await read();
    if (width === 320) {
      for (let n = 0; n < 10; n++) {
        await aim([5.6, 8]);
        await fire();
      }
      await shot('loss');
      assert.match(
        await p.locator('.riptide output').innerText(),
        /Out of shots! 0 pts/,
      );
      await button('start');
      await shot('replay');
      assert.match(await p.locator('.riptide strong').innerText(), /10 shots/);
      assert.deepEqual(errors, []);
      await p.close();
      continue;
    }
    let i = 0;
    for (const step of [
      [2.6, 5],
      [8, 2, 'vault'],
      [8, 9.8],
      [7, 4.2, 'vault'],
      [1.5, 2, 'vault'],
      [6.95, 7.9, 'vault'],
      [8.1, 6.7],
      [3.7, 2.7, 'vault'],
      [2, 1.6],
    ]) {
      await aim(step);
      i++;
      if ([2, 4, 6, 8].includes(i)) await shot('preview' + i);
      await fire(i === 2 ? 'jump' : i === 6 ? 'flight' : null);
    }
    await shot('win');
    assert.equal(await stage.getAttribute('data-score'), '1980');
    assert.match(
      await p.locator('.riptide output').innerText(),
      /All bays clear!/,
    );
    await button('start');
    await shot('replay');
    assert.equal(await stage.getAttribute('data-score'), '0');
    assert.match(await p.locator('.riptide strong').innerText(), /10 shots/);
    await aim([5.7, 5.4, 'bank']);
    await shot('bank');
    await fire();
    assert.equal(await stage.getAttribute('data-score'), '100');
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
