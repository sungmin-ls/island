// 最终视觉确认：移动中截图 + 自动寻路提示条截图
const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const OUT = path.join(__dirname, "shots");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--disable-features=CalculateNativeWinOcclusion"] });
  const p = await b.newPage({ viewport: { width: 1024, height: 576 } });
  const errs = []; p.on("pageerror", e => errs.push(String(e).slice(0, 150)));
  await p.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) })); if (s.qa && s.fw) break; await sleep(1000); }

  // 自动寻路进行中：设起点后触发，等几帧让画面走到桥上
  await p.evaluate(() => { window.__qa.set(20, 6, undefined, "walk"); window.__qa.cam(0); window.__qa.pitch(0.35); window.__qa.snapCam(); window.__qa.autoWalkTo("水屋"); });
  for (let i = 0; i < 18; i++) await p.evaluate(() => window.__qa.step(1 / 60, 3));
  await sleep(400);
  await p.screenshot({ path: path.join(OUT, "autowalk_walking.png"), timeout: 120000 });
  console.log("SHOT autowalk_walking.png", "autowalk-on=", await p.evaluate(() => document.getElementById("autowalk").classList.contains("on")));
  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 3)));
  await b.close();
})().catch(e => console.error("FATAL", String(e).slice(0, 400)));
