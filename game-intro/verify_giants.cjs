// 验收：鲸鲨 / 海豚物种加入 + 移动顺滑功能回归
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
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 220)));
  page.on("console", (m) => { if (m.type() === "error") errs.push("console:" + m.text().slice(0, 180)); });

  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }

  // 1. 生物实例与图鉴
  const data = await page.evaluate(() => {
    const g = window.__giantDebug;
    const marine = window.__marineDebug.targets.filter(t => t.id === "whale-shark" || t.id === "dolphin");
    return {
      whales: g.whaleSharks.length, dolphins: g.dolphins.length,
      marineTargets: marine.length,
      whaleY: g.whaleSharks.map(w => +w.mesh.position.y.toFixed(1)),
      dolphinY: g.dolphins.map(d => +d.mesh.position.y.toFixed(1)),
      dexHas: ["whale-shark", "dolphin"].map(id => !!window.__qa.routes && id), // placeholder
    };
  });
  console.log("SPECIES:", JSON.stringify(data));

  // 2. 游动：记录位置，推进后比较
  const p0 = await page.evaluate(() => {
    const g = window.__giantDebug;
    return { w: g.whaleSharks[0].mesh.position.toArray(), d: g.dolphins[0].mesh.position.toArray() };
  });
  await sleep(2500);
  const p1 = await page.evaluate(() => {
    const g = window.__giantDebug;
    return { w: g.whaleSharks[0].mesh.position.toArray(), d: g.dolphins[0].mesh.position.toArray() };
  });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(2);
  console.log("SWIMMING: whale moved", dist(p0.w, p1.w), "m | dolphin moved", dist(p0.d, p1.d), "m");

  // 3. 图鉴 UI 是否包含新物种
  const dex = await page.evaluate(() => {
    if (window.hxUI && window.hxUI.openBag) window.hxUI.openBag("dex");
    const html = document.getElementById("hxGrid") ? document.getElementById("hxGrid").innerHTML : "";
    return { hasWhale: html.includes("鲸鲨"), hasDolphin: html.includes("海豚"), gridLen: html.length };
  });
  console.log("DEX UI:", JSON.stringify(dex));

  // 4. 手绘图卡能否渲染（直接查 SPECIES 与 cuteArt 产出）
  const art = await page.evaluate(() => {
    const el = document.getElementById("hxGrid");
    return { whaleImg: /whale-shark/.test(el ? el.innerHTML : ""), dolphinImg: /dolphin/.test(el ? el.innerHTML : "") };
  });
  console.log("DEX IDs:", JSON.stringify(art));

  // 5. 移动功能回归：缓动 + 点击寻路
  await page.evaluate(() => {
    if (window.hxUI && window.hxUI.closeModals) window.hxUI.closeModals();
    window.__qa.set(18, 45, undefined, "walk"); window.__qa.cam(0); window.__qa.key("w", true);
  });
  const accel = [];
  for (let i = 0; i < 6; i++) {
    await page.evaluate(() => window.__qa.step(1 / 60, 4));
    accel.push(+Math.abs((await page.evaluate(() => window.__qa.get())).z - 45).toFixed(2));
  }
  console.log("WASD accel:", JSON.stringify(accel));
  await page.evaluate(() => window.__qa.key("w", false));

  await page.evaluate(() => { window.__qa.set(20, 6, undefined, "walk"); window.__qa.autoWalkTo("水屋"); });
  let reached = false;
  for (let i = 0; i < 400; i++) {
    await page.evaluate(() => window.__qa.step(1 / 60, 3));
    if (!(await page.evaluate(() => window.__qa.autoWalkState()))) { reached = true; break; }
  }
  const end = await page.evaluate(() => window.__qa.get());
  console.log("AUTOWALK reached:", reached, "at", end.x.toFixed(1), end.z.toFixed(1), end.mode, end.surface);

  console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 6)));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 600)));
