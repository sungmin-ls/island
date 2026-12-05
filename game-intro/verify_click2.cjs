// 扫描屏幕像素找到能命中建筑的坐标，然后真实点击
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

  // 玩家站水屋群旁，朝水屋；扫描屏幕找可点击点
  const target = await page.evaluate(() => {
    window.__qa.set(28, 14, undefined, "walk");
    window.__qa.cam(-0.9); window.__qa.pitch(0.25); window.__qa.snapCam();
    const cam = window.__qa.camera;
    cam.updateMatrixWorld(true);
    const THREE = window.THREE;
    // 用所有 clickable 的 world 顶点投影，找落在屏幕内的点
    const out = [];
    window.__qa.scene.traverse(o => {
      if (!(o.userData && o.userData.clickDest)) return;
      const label = o.userData.clickDest.label;
      const v = new THREE.Vector3();
      o.traverse(m => {
        if (!m.isMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position) return;
        const pos = m.geometry.attributes.position;
        m.updateWorldMatrix(true, false);
        for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 120))) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(cam);
          const x = Math.round((v.x + 1) / 2 * innerWidth), y = Math.round((1 - v.y) / 2 * innerHeight);
          if (x > 5 && x < innerWidth - 5 && y > 5 && y < innerHeight - 5 && v.z < 1) {
            out.push({ x, y, label });
          }
        }
      });
    });
    return out.slice(0, 30);
  });
  console.log("SCREEN CANDIDATES:", JSON.stringify(target.slice(0, 8)), "count=", target.length);

  let clicked = null;
  for (const c of target) {
    await page.mouse.click(c.x, c.y);
    await sleep(150);
    const st = await page.evaluate(() => window.__qa.autoWalkState());
    if (st) { clicked = { px: c.x, py: c.y, state: st }; break; }
  }
  console.log("REAL CLICK RESULT:", JSON.stringify(clicked));
  console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 4)));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
