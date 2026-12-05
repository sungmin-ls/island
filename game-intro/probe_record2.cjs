// 逐帧录制验证 v2：从页面加载前接管 rAF + 虚拟时钟，加防节流参数
const path = require("path");
const fs = require("fs");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");

const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const OUT = path.join(__dirname, "frames_probe2");
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
      "--allow-file-access-from-files",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      "--disable-features=CalculateNativeWinOcclusion",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 220)));

  await page.addInitScript(() => {
    // 1) 让 WebGL canvas 可随时读取像素
    const origGet = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, a) {
      if (/webgl/i.test(String(t))) a = Object.assign({}, a || {}, { preserveDrawingBuffer: true });
      return origGet.call(this, t, a);
    };
    // 2) 从第一帧就接管 rAF，建立虚拟时钟
    const queue = [];
    window.__rafQueue = queue;
    window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    let vt = 1000;
    Object.defineProperty(performance, "now", { value: () => vt, configurable: true, writable: true });
    window.__tick = (dtMs) => {
      vt += dtMs;
      const list = queue.splice(0, queue.length);
      for (const cb of list) {
        try { cb(vt); } catch (e) { window.__rafErr = String(e && e.message || e); }
      }
    };
    window.__vt = () => vt;
  });

  await page.goto(BASE + "?demo=reef", { waitUntil: "domcontentloaded", timeout: 60000 });

  let ready = null;
  for (let i = 0; i < 40; i++) {
    // 加载期间也推进帧，避免依赖 rAF 的初始化卡住
    await page.evaluate(() => { for (let k = 0; k < 3; k++) window.__tick(1000 / 30); });
    ready = await page.evaluate(() => ({
      qa: !!window.__qa,
      fw: !!(window.FishWorld && window.FishWorld.ready),
      q: window.__rafQueue.length,
      err: window.__rafErr || null,
      vt: window.__vt(),
    }));
    if (ready.qa && ready.fw) { console.log("READY poll", i, JSON.stringify(ready)); break; }
    await sleep(150);
  }
  console.log("STATE:", JSON.stringify(ready));

  // 连续录制 N 帧
  const N = 30;
  const t0 = Date.now();
  const frames = await page.evaluate((N) => {
    const canvas = document.querySelector("canvas");
    const out = [];
    for (let i = 0; i < N; i++) {
      window.__tick(1000 / 30);
      out.push(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
    }
    return { out, err: window.__rafErr || null, q: window.__rafQueue.length, vt: window.__vt() };
  }, N);

  frames.out.forEach((b64, i) => {
    fs.writeFileSync(path.join(OUT, `f_${String(i + 1).padStart(4, "0")}.jpg`), Buffer.from(b64, "base64"));
  });
  const dt = (Date.now() - t0) / 1000;
  const sizes = frames.out.map((b) => Math.round((b.length * 3) / 4 / 1024));
  console.log(`RECORDED ${N} frames in ${dt.toFixed(1)}s (${(N / dt).toFixed(1)} fps)`);
  console.log("kb range:", Math.min(...sizes), "-", Math.max(...sizes));
  console.log("post:", JSON.stringify({ err: frames.err, q: frames.q, vt: frames.vt }));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
