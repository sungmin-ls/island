// 探测路径网络与当前移动表现
const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
      "--disable-features=CalculateNativeWinOcclusion"],
  });
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 } });
  page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 200)));
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }

  const data = await page.evaluate(() => {
    const R = window.__qa.routes();
    const surfs = R.surfaces.map((s, i) => ({
      i, kind: s.kind, x: +s.x.toFixed(1), z: +s.z.toFixed(1),
      halfW: +s.halfW.toFixed(1), halfL: +s.halfL.toFixed(1), y: +s.y.toFixed(2),
      junctions: (s.junctions || []).map(j => R.surfaces.indexOf(j)),
      endpoints: (s.endpoints || []).map(e => ({ x: +e.x.toFixed(1), z: +e.z.toFixed(1) })),
      entry: s.entryPoint ? { x: +s.entryPoint.x.toFixed(1), z: +s.entryPoint.z.toFixed(1) } : null,
      homeBridge: s.homeBridge ? R.surfaces.indexOf(s.homeBridge) : null,
      mainBridge: s.mainBridge ? R.surfaces.indexOf(s.mainBridge) : null,
    }));
    return {
      player: window.__qa.get(),
      surfaces: surfs,
      villas: R.villas.map(v => ({ x: +v.x.toFixed(1), z: +v.z.toFixed(1), type: v.type, scale: v.scale, surface: v.surface ? R.surfaces.indexOf(v.surface) : null })),
      islands: R.islands.map(s => ({ x: +s.x.toFixed(1), z: +s.z.toFixed(1), r: +s.r.toFixed(1), name: s.name })),
    };
  });
  console.log("PLAYER:", JSON.stringify(data.player));
  console.log("ISLANDS:", JSON.stringify(data.islands));
  console.log("SURFACES:");
  data.surfaces.forEach(s => console.log(" ", JSON.stringify(s)));
  console.log("VILLAS:", data.villas.length);
  data.villas.forEach((v, i) => console.log(" ", i, JSON.stringify(v)));

  // 当前 WASD 移动：记录每步位置，看是否顿挫
  await page.evaluate(() => { window.__qa.set(18, 45, undefined, 'walk'); window.__qa.cam(0); window.__qa.key('w', true); });
  const trace = [];
  for (let i = 0; i < 12; i++) {
    await page.evaluate(() => window.__qa.step(1 / 30, 3));
    const p = await page.evaluate(() => window.__qa.get());
    trace.push({ x: +p.x.toFixed(3), z: +p.z.toFixed(3), y: +p.y.toFixed(3), mode: p.mode });
  }
  console.log("MOVE TRACE (qa.step 0.1s each):", JSON.stringify(trace));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
