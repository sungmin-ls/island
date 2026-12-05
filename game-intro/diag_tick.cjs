const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 200)));
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, a) {
      if (/webgl/i.test(String(t))) a = Object.assign({}, a || {}, { preserveDrawingBuffer: true });
      return orig.call(this, t, a);
    };
  });
  await page.goto(BASE + "?demo=reef", { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 30; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(2000);
  }

  console.log("BEFORE:", await page.evaluate(() => ({
    elapsed: typeof elapsed !== "undefined" ? elapsed : "NO",
    perfNow: performance.now(),
    rafIsNative: /native code/.test(String(window.requestAnimationFrame)),
    canvasW: document.querySelector("canvas").width,
  })));

  await page.evaluate(() => {
    const queue = [];
    window.__rafQueue = queue;
    window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    let vt = performance.now();
    Object.defineProperty(performance, "now", { value: () => vt, configurable: true, writable: true });
    window.__tick = (dtMs) => {
      vt += dtMs;
      const list = queue.splice(0, queue.length);
      for (const cb of list) { try { cb(vt); } catch (e) { window.__tickErr = e.message; } }
    };
  });

  for (let i = 0; i < 10; i++) {
    await sleep(300);
    const n = await page.evaluate(() => window.__rafQueue.length);
    console.log("poll", i, "queue", n);
    if (n > 0) break;
  }

  const r = await page.evaluate(() => {
    const before = { elapsed, perf: performance.now(), q: window.__rafQueue.length, tickErr: window.__tickErr || null };
    const f0 = window.FishWorld && window.FishWorld.fish[0] ? window.FishWorld.fish[0].node.position.toArray() : null;
    for (let i = 0; i < 10; i++) window.__tick(1000 / 30);
    const f1 = window.FishWorld && window.FishWorld.fish[0] ? window.FishWorld.fish[0].node.position.toArray() : null;
    return { before, after: { elapsed, perf: performance.now(), q: window.__rafQueue.length, tickErr: window.__tickErr || null }, f0, f1 };
  });
  console.log("RESULT:", JSON.stringify(r, null, 2));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 400)));
