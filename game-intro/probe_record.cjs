// 可行性验证：接管帧时钟，逐帧渲染并抓取 canvas 像素，检查画面是否连续变化 + 测速
const path = require("path");
const fs = require("fs");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");

const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const OUT = path.join(__dirname, "frames_probe");
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 240)));

  // 让 WebGL canvas 可随时读取像素
  await page.addInitScript(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, attrs) {
      if (/webgl/i.test(String(type))) {
        attrs = Object.assign({}, attrs || {}, { preserveDrawingBuffer: true });
      }
      return orig.call(this, type, attrs);
    };
  });

  await page.goto(BASE + "?demo=reef", { waitUntil: "domcontentloaded", timeout: 60000 });

  // 等待游戏与鱼群就绪
  for (let i = 0; i < 30; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) { console.log("READY at poll", i); break; }
    await sleep(2000);
  }

  // 接管 rAF 与 performance.now，建立虚拟时钟
  await page.evaluate(() => {
    const queue = [];
    window.__rafQueue = queue;
    const realRaf = window.requestAnimationFrame.bind(window);
    window.__realRaf = realRaf;
    window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    let vt = performance.now();
    Object.defineProperty(performance, "now", { value: () => vt, configurable: true, writable: true });
    window.__tick = (dtMs) => {
      vt += dtMs;
      const list = queue.splice(0, queue.length);
      for (const cb of list) { try { cb(vt); } catch (e) { console.error("TICKERR", e.message); } }
    };
  });

  // 等浏览器把已在途的那一帧回调交回队列
  for (let i = 0; i < 20; i++) {
    const n = await page.evaluate(() => window.__rafQueue.length);
    if (n > 0) { console.log("RAF captured:", n); break; }
    await sleep(100);
  }

  const N = 24;
  const t0 = Date.now();
  const frames = await page.evaluate((N) => {
    const canvas = document.querySelector("canvas");
    const out = [];
    for (let i = 0; i < N; i++) {
      window.__tick(1000 / 30);
      out.push(canvas.toDataURL("image/jpeg", 0.82).split(",")[1]);
    }
    return out;
  }, N);

  frames.forEach((b64, i) => {
    fs.writeFileSync(path.join(OUT, `f_${String(i + 1).padStart(4, "0")}.jpg`), Buffer.from(b64, "base64"));
  });
  const dt = (Date.now() - t0) / 1000;
  const sizes = frames.map((b) => Math.round((b.length * 3) / 4));
  console.log(`RECORDED ${N} frames in ${dt.toFixed(1)}s (${(N / dt).toFixed(1)} fps)`);
  console.log("jpg size kb:", Math.min(...sizes) / 1024 | 0, "-", Math.max(...sizes) / 1024 | 0);
  console.log("queue left:", await page.evaluate(() => window.__rafQueue.length));
  console.log("canvas:", await page.evaluate(() => { const c = document.querySelector("canvas"); return c.width + "x" + c.height; }));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
