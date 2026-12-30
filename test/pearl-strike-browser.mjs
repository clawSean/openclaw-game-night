import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN,
});
const origin = process.env.APP_ORIGIN || "http://127.0.0.1:18463";
const pages = [],
  errors = [];
try {
  let invite;
  for (const width of [320, 390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 820 },
      hasTouch: true,
    });
    p.setDefaultTimeout(6000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.route("https://telegram.org/**", (r) => r.abort());
    await p.goto(invite || origin + "/?game=pearl-strike");
    await p.fill("form input", "Diver" + width);
    await p.tap("form button");
    await p.waitForSelector("#invite");
    invite = await p.inputValue(".strike input");
    assert.match(invite, /room=[a-f0-9]{32}$/);
    pages.push(p);
  }
  const [a] = pages;
  await a.tap("#backButton");
  await a.tap('[data-game="pearl-strike"]');
  await a.waitForSelector("#invite");
  assert.equal(await a.inputValue(".strike input"), invite);
  for (const body of ["{", "x".repeat(5000)]) {
    const res = await fetch(
      origin +
        "/api/games/pearl-strike/rooms/" +
        new URL(invite).searchParams.get("room") +
        "/join",
      { method: "POST", body },
    );
    assert.equal(res.status, 400);
  }
  await a.getByText("Start with 3").tap();
  for (let round = 1; round <= 5; round++) {
    for (const [i, p] of pages.entries()) {
      await p.waitForSelector("[data-reef]");
      await p.tap('[data-reef="' + (round === 1 ? 2 : i) + '"]');
      if (i === 0 && round === 1) await p.tap("#flare");
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (round === 1)
        await p.screenshot({
          path: ".work/strike-" + p.viewportSize().width + ".png",
          fullPage: true,
        });
      await p.tap("[data-act=lock]");
      if (round === 1 && !i) {
        await p.reload();
        await p.getByText(/Locked ·/).waitFor();
      }
    }
    for (const p of pages) {
      await p.waitForSelector("[data-act=ready]");
      if (round === 5) {
        assert.match(await p.innerText("#psTitle"), /Diver1440/);
        await p.screenshot({
          path: ".work/strike-end-" + p.viewportSize().width + ".png",
          fullPage: true,
        });
      }
      await p.tap("[data-act=ready]");
    }
  }
  for (const p of pages) await p.getByText(/Match 2 · Dive 1/).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS three contexts, five dives, reconnect, winner, rematch");
} finally {
  await browser.close();
}
