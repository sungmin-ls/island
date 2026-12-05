// 验收：WASD 缓动 + 点击建筑自动寻路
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
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error") errs.push("console:" + m.text().slice(0, 160)); });

  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }

  console.log("CLICKABLES:", JSON.stringify(await page.evaluate(() => window.__qa.clickables())));

  // ---------- 测试 1：起步缓动 ----------
  await page.evaluate(() => {
    window.__qa.set(18, 45, undefined, "walk");
    window.__qa.cam(0); // 朝 -Z
    window.__qa.key("w", true);
  });
  const accel = [];
  for (let i = 0; i < 10; i++) {
    await page.evaluate(() => window.__qa.step(1 / 60, 4));
    const p = await page.evaluate(() => window.__qa.get());
    accel.push(+Math.abs(p.z - 45).toFixed(3));
  }
  // 松手后滑行
  await page.evaluate(() => window.__qa.key("w", false));
  const coast = [];
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.__qa.step(1 / 60, 4));
    const p = await page.evaluate(() => window.__qa.get());
    coast.push(+p.z.toFixed(3));
  }
  const inc = accel.every((v, i) => i === 0 || v >= accel[i - 1] - 0.01);
  const dec = coast.every((v, i) => i === 0 || v <= coast[i - 1] + 0.01);
  console.log("ACCEL distances:", JSON.stringify(accel), "increasing:", inc);
  console.log("COAST positions:", JSON.stringify(coast), "decreasing:", dec);

  // ---------- 测试 2：自动寻路到水屋 ----------
  async function testAuto(label, start) {
    await page.evaluate((s) => window.__qa.set(s.x, s.z, undefined, "walk"), start);
    const ok = await page.evaluate((l) => window.__qa.autoWalkTo(l), label);
    const st0 = await page.evaluate(() => window.__qa.autoWalkState());
    console.log(`AUTO ${label}: started=${ok} state=${JSON.stringify(st0)}`);
    if (!ok) return { label, ok: false };
    // 逐帧推进（用 game 自己的 step，含 updatePlayer）
    let reached = false, frames = 0, maxStuck = 0;
    for (let i = 0; i < 900; i++) {
      await page.evaluate(() => window.__qa.step(1 / 60, 2));
      frames++;
      const s = await page.evaluate(() => ({
        p: window.__qa.get(), a: window.__qa.autoWalkState(),
      }));
      maxStuck = Math.max(maxStuck, s.a ? s.a.stuck : 0);
      if (!s.a) { reached = true; break; }
    }
    const p = await page.evaluate(() => window.__qa.get());
    console.log(`AUTO ${label}: reached=${reached} frames=${frames} final=(${p.x.toFixed(1)},${p.z.toFixed(1)}) mode=${p.mode} maxStuck=${maxStuck.toFixed(2)}`);
    return { label, ok: reached, final: p, frames };
  }

  const r1 = await testAuto("水屋", { x: 34.4, z: 17.6 }); // 起点就在水屋门口 → 应立即到达
  const r2 = await testAuto("水屋", { x: 18, z: 40 });     // 主岛台阶 → 走到水屋
  const r3 = await testAuto("度假水屋", { x: 15, z: 20 }); // 沙滩 → 大别墅

  // ---------- 测试 3：点击真实射线 ----------
  // 把相机对准水屋群，用投影算屏幕坐标后真实点击
  const realClick = await page.evaluate(() => {
    const q = window.__qa;
    q.set(30, 12, undefined, "walk");
    q.cam(0); q.pitch(0.3);
    q.snapCam();
    return true;
  });
  await sleep(300);
  console.log("REAL CLICK setup:", realClick);

  console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 5)));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 600)));
