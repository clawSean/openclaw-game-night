// PLAYWRIGHT_MODULE may point to an existing Playwright installation's index.mjs.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE || "playwright"
);
const dir = ".work/overnight-catch";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
try {
  for (const [width, height] of [
    [390, 844],
    [1100, 830],
    [320, 640],
    [844, 390],
  ]) {
    const touch = width !== 1100;
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: touch,
      isMobile: touch,
    });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    // Serve the actual local shell, injecting the proposed integration in memory only.
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.host !== "catch.test") return route.abort();
      let path =
        "public" + (url.pathname === "/" ? "/index.html" : url.pathname);
      if (path === "public/app.js") {
        let body = await readFile(path, "utf8");
        if (!body.includes("mountCatch")) {
          const start = body.indexOf("  if (id === 'keel-over') {");
          const end = body.indexOf("\n  }", start) + 4;
          assert.ok(start > 0 && end > start);
          body =
            body.slice(0, start) +
            body
              .slice(start, end)
              .replaceAll("keel-over", "cut-the-catch")
              .replaceAll("mountKeel", "mountCatch") +
            "\n" +
            body.slice(start);
          body = body.replace(
            "const games = [",
            "const games = [{id:'cut-the-catch',name:'Cut the Catch',icon:'🐟',tag:'SOLO',desc:'Split the tray.',color:'gold'},",
          );
        }
        return route.fulfill({ body, contentType: "text/javascript" });
      }
      if (!/\.(js|html|css)$/.test(path)) return route.abort();
      return route.fulfill({ path });
    });
    page.on("pageerror", console.error);
    await page.goto("https://catch.test/?game=cut-the-catch");
    const root = page.locator(".catchGame");
    await root.waitFor({ timeout: 4000 });
    const click = async (locator) => (touch ? locator.tap() : locator.click());
    const act = async (id) => click(root.locator('[data-act="' + id + '"]'));
    const shot = async (name) => {
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.screenshot({ path: dir + "/" + width + "-" + name + ".png" });
    };
    const game = async (moves, expected, scores) => {
      for (const [i, m] of moves.entries()) {
        if (typeof m === "number") {
          assert.ok(await root.locator("[data-act=seal]").isDisabled());
          for (let n = 0; n < 6; n++) if (m & (1 << n)) await act(n);
          if (i === 0) await shot("cut-" + expected);
          await act("seal");
        } else {
          if (i === 1) await shot("choose-" + expected);
          await act(m);
        }
      }
      assert.equal(await root.locator("h2").innerText(), expected);
      assert.deepEqual(
        await root.locator("article strong").allTextContents(),
        scores.map(String),
      );
      assert.ok(
        await root
          .locator("h2")
          .evaluate(
            (el) =>
              el.getBoundingClientRect().top >= 0 &&
              el.getBoundingClientRect().bottom <= innerHeight,
          ),
      );
      await shot(expected.replace(" ", "-"));
    };
    await shot("open");
    if (!touch) {
      const first = root.locator('[data-act="0"]');
      await first.press("Space");
      assert.ok(await root.locator("[data-act=seal]").isEnabled());
      await page.keyboard.press("Enter");
      assert.ok(await root.locator("[data-act=seal]").isDisabled());
    }
    await game([7, "A", 7, "A", 7, "A"], "You win", [65, 49]);
    await act("retry");
    assert.deepEqual(await root.locator("article strong").allTextContents(), [
      "0",
      "0",
    ]);
    await shot("replay");
    await game([15, "B", 7, "A", 7, "A"], "Pike wins", [58, 61]);
    await act("mirror");
    await game(["A", 19, "A", 7, "A", 7], "Shared win", [45, 45]);
    await act("next");
    assert.match(await root.locator("header").innerText(), /PIER 02/);
    await click(page.locator("#backButton"));
    assert.equal(await root.count(), 0);
    assert.deepEqual(errors, []);
    console.log(width, "passed");
    await page.close();
  }
} finally {
  await browser.close();
}
