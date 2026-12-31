import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const { chromium } = await import(process.env.PLAYWRIGHT_PATH || 'playwright');
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
});
const out =
  process.env.SCREENSHOT_PATH ||
  '.work/overnight-panel-20261231/riptide-evidence';
await mkdir(out, { recursive: true });
try {
  for (const width of [1440, 390, 320]) {
    const touch = width < 600,
      height = width === 320 ? 640 : 844;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: touch,
      hasTouch: touch,
    });
    const errors = [];
    p.setDefaultTimeout(3500);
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
    await shot('start');
    console.log(
      width,
      await canvas.boundingBox(),
      await p.locator('[data-start]').boundingBox(),
    );

    const button = (sel) =>
      p.locator('[data-' + sel + ']')[touch ? 'tap' : 'click']();
    const rect = await canvas.boundingBox(),
      go = await p.locator('[data-start]').boundingBox();
    assert.ok(go.y + go.height < height);
    assert.equal(
      await p.locator('html').evaluate((el) => el.scrollWidth),
      width,
    );
    const fire = async (tag) => {
      if (touch) await button('start');
      else await p.keyboard.press('Space');
      if (tag) {
        await p.waitForTimeout(375);
        await shot(tag);
      }
      await p.locator('#gameMount>div:not([data-mode=running])').waitFor();
    };
    const aim = async (x, y, v) => {
      const a = rect.x + (rect.width * (250 + (x - 5) * (36 + y * 0.68))) / 500,
        b = rect.y + (rect.height * (42 + y * (34 + 0.42 * y))) / 550;
      if (touch) await p.touchscreen.tap(a, b);
      else await p.mouse.click(a, b);
      if (v) {
        if (touch) await button('vault');
        else await p.keyboard.press('v');
      }
    };
    const report = async () =>
      console.log(
        width,
        await p.locator('.riptide header').innerText(),
        await p.locator('.riptide output').innerText(),
      );
    if (width !== 320) {
      let i = 0;
      for (const [x, y, v] of [
        [2.6, 5],
        [8, 2, 1],
        [8, 9.8],
        [7, 4.2, 1],
        [1.5, 2, 1],
        [6.95, 7.9, 1],
        [8.1, 6.7],
        [3.7, 2.7, 1],
        [2, 1.6],
      ]) {
        await aim(x, y, v);
        if (++i === 2 || i === 4) await shot('preview' + i);
        await fire(i === 2 ? 'jump' : null);
        await report();
      }
      await shot('win');
      assert.match(
        await p.locator('output').innerText(),
        /All bays clear! 1980 pts/,
      );
      await button('start');
    }
    for (let i = 0; i < 10; i++) {
      await aim(5.6, 8);
      await fire();
    }
    await shot('loss');
    await report();
    assert.match(await p.locator('output').innerText(), /Out of shots! 0 pts/);
    await button('start');
    await shot('replay');
    assert.match(await p.locator('.riptide strong').innerText(), /10 shots/);
    assert.deepEqual(errors, []);
    await p.close();
  }
} finally {
  await browser.close();
}
