// 快速验收：鲸鲨/海豚物种 + 游动 + 图鉴 + 移动回归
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

  // 1. 实例 + 游动（用 QA 暴露的 update 驱动，不依赖 rAF）
  const r = await page.evaluate(() => {
    const g = window.__giantDebug;
    const before = { w: g.whaleSharks[0].mesh.position.toArray(), d: g.dolphins[0].mesh.position.toArray() };
    for (let i = 0; i < 120; i++) window.__qa.step(1 / 30, 1);
    // 用 debug 暴露的更新函数推进大型生物
    if (window.__giantDebug.tick) window.__giantDebug.tick(4, 4);
    const after = { w: g.whaleSharks[0].mesh.position.toArray(), d: g.dolphins[0].mesh.position.toArray() };
    const dist = (a, b) => +Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(2);
    return {
      whales: g.whaleSharks.length, dolphins: g.dolphins.length,
      whaleMoved: dist(before.w, after.w), dolphinMoved: dist(before.d, after.d),
      whaleY: +after.w[1].toFixed(1), dolphinY: +after.d[1].toFixed(1),
      targets: window.__marineDebug.targets.filter(t => t.id === "whale-shark" || t.id === "dolphin").length,
    };
  });
  console.log("SPECIES/SWIM:", JSON.stringify(r));

  // 2. 图鉴渲染
  const dex = await page.evaluate(() => {
    window.hxUI.openBag("dex");
    const html = document.getElementById("hxGrid").innerHTML;
    const cells = (html.match(/hx-cell/g) || []).length;
    return { hasWhale: html.includes("鲸鲨"), hasDolphin: html.includes("海豚"), cells };
  });
  console.log("DEX:", JSON.stringify(dex));

  // 3. 手绘图卡详情
  const detail = await page.evaluate(() => {
    window.hxUI.showSpeciesCard("whale-shark");
    const a = document.getElementById("hxSpName") ? document.getElementById("hxSpName").textContent : "?";
    window.hxUI.showSpeciesCard("dolphin");
    const b = document.getElementById("hxSpName") ? document.getElementById("hxSpName").textContent : "?";
    return { whale: a, dolphin: b };
  });
  console.log("CARD:", JSON.stringify(detail));

  // 4. 移动回归
  const move = await page.evaluate(() => {
    window.hxUI.closeModals && window.hxUI.closeModals();
    window.__qa.set(18, 45, undefined, "walk"); window.__qa.cam(0); window.__qa.key("w", true);
    const a = [];
    for (let i = 0; i < 6; i++) { window.__qa.step(1 / 60, 4); a.push(+Math.abs(window.__qa.get().z - 45).toFixed(2)); }
    window.__qa.key("w", false);
    window.__qa.set(20, 6, undefined, "walk");
    const started = window.__qa.autoWalkTo("水屋");
    const pts = window.__qa.autoWalkState();
    return { accel: a, autoStarted: started, autoPts: pts ? pts.total : 0 };
  });
  console.log("MOVE:", JSON.stringify(move));

  console.log("ERRORS:", errs.length, JSON.stringify(errs.slice(0, 6)));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 600)));
