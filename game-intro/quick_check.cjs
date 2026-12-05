const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
      "--disable-features=CalculateNativeWinOcclusion"],
  });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 180)));
  await p.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 30; i++) {
    const s = await p.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }
  const r = await p.evaluate(() => {
    const g = window.__giantDebug;
    const before = g.whaleSharks[0].mesh.position.clone();
    g.tick(3, 3);
    const after = g.whaleSharks[0].mesh.position;
    window.hxUI.openBag("dex");
    const html = document.getElementById("hxGrid").innerHTML;
    return {
      whales: g.whaleSharks.length, dolphins: g.dolphins.length,
      moved: +before.distanceTo(after).toFixed(2),
      hasWhale: html.includes("鲸鲨"), hasDolphin: html.includes("海豚"),
      cells: (html.match(/hx-cell/g) || []).length,
    };
  });
  console.log("RESULT", JSON.stringify(r));
  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 4)));
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 400)));
