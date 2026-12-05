// 基准测试：不同分辨率 + 关抗锯齿下的逐帧录制速度
const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function bench(browser, label, w, h, n) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.addInitScript(() => {
    const origGet = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (t, a) {
      if (/webgl/i.test(String(t))) a = Object.assign({}, a || {}, { preserveDrawingBuffer: true, antialias: false });
      return origGet.call(this, t, a);
    };
    const queue = [];
    window.__rafQueue = queue;
    window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
    window.cancelAnimationFrame = () => {};
    let vt = 1000;
    Object.defineProperty(performance, "now", { value: () => vt, configurable: true, writable: true });
    window.__tick = (dt) => { vt += dt; const l = queue.splice(0, queue.length); for (const cb of l) { try { cb(vt); } catch (e) { window.__rafErr = String(e); } } };
  });
  await page.goto(BASE + "?demo=swim", { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => { for (let k = 0; k < 3; k++) window.__tick(1000 / 24); });
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(120);
  }
  const t0 = Date.now();
  const r = await page.evaluate((n) => {
    const canvas = document.querySelector("canvas");
    const kb = [];
    for (let i = 0; i < n; i++) {
      window.__tick(1000 / 24);
      kb.push(Math.round(canvas.toDataURL("image/jpeg", 0.8).length / 1365));
    }
    return { kb, err: window.__rafErr || null };
  }, n);
  const dt = (Date.now() - t0) / 1000;
  console.log(`${label}: ${n} frames in ${dt.toFixed(1)}s = ${(dt / n).toFixed(2)}s/frame | kb ${Math.min(...r.kb)}-${Math.max(...r.kb)} | err=${r.err}`);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
      "--disable-features=CalculateNativeWinOcclusion"],
  });
  await bench(browser, "960x540 AAoff", 960, 540, 8);
  await bench(browser, "1280x720 AAoff", 1280, 720, 6);
  await bench(browser, "800x450 AAoff", 800, 450, 8);
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 400)));
