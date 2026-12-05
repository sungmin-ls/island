// 真实鼠标点击建筑射线 + 连通路线全程验收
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
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }

  // 找大别墅在屏幕上的投影位置：遍历可见 mesh 顶点，取大别墅 group 的屏幕包围盒中心
  const spot = await page.evaluate(() => {
    const q = window.__qa, cam = q.camera;
    q.set(18, 33, undefined, "walk"); q.cam(0); q.pitch(0.35); q.snapCam();
    cam.updateMatrixWorld(true);
    let g = null;
    const s = q.scene;
    s.traverse(o => { if (o.userData && o.userData.clickDest && o.userData.clickDest.label === "度假水屋") g = o; });
    if (!g) return null;
    const box = new window.THREE.Box3().setFromObject(g);
    const c = box.getCenter(new window.THREE.Vector3());
    c.y = box.max.y - 2;
    const p = c.clone().project(cam);
    return { x: Math.round((p.x + 1) / 2 * innerWidth), y: Math.round((1 - p.y) / 2 * innerHeight), center: c.toArray() };
  });
  console.log("VILLA SCREEN SPOT:", JSON.stringify(spot));

  if (spot && spot.x > 0 && spot.x < 960 && spot.y > 0 && spot.y < 540) {
    await page.mouse.click(spot.x, spot.y);
    await sleep(400);
    const st = await page.evaluate(() => window.__qa.autoWalkState());
    console.log("REAL CLICK -> autowalk:", JSON.stringify(st));
  } else {
    console.log("VILLA off-screen, skipping mouse click");
  }

  // 连通路线全程：从水屋主桥一端走到另一栋水屋
  await page.evaluate(() => {
    window.__qa.set(34, 16, undefined, "walk");
    const ok = window.__qa.autoWalkTo("水屋");
    window.__autoStart = ok;
  });
  const started = await page.evaluate(() => window.__autoStart);
  console.log("BRIDGE AUTO start:", started, JSON.stringify(await page.evaluate(() => window.__qa.autoWalkState())));
  let reached = false;
  for (let i = 0; i < 700; i++) {
    await page.evaluate(() => window.__qa.step(1 / 60, 3));
    const s = await page.evaluate(() => window.__qa.autoWalkState());
    if (!s) { reached = true; break; }
  }
  const p = await page.evaluate(() => window.__qa.get());
  console.log("BRIDGE AUTO result: reached=", reached, "pos=", p.x.toFixed(1), p.z.toFixed(1), "surface=", p.surface);
  console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 4)));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
