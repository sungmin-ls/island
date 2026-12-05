const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const DIR = "D:/island/海岛游戏-20261203/海岛游戏/game-intro/_packtest";
const FILE = "file:///" + path.join(DIR, "index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 220)));
  await p.goto(FILE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => !!(window.__qa && window.FishWorld && window.FishWorld.ready && window.__giantDebug));
    if (ok) break;
    await sleep(1000);
  }
  const r = await p.evaluate(() => {
    const g = window.__giantDebug, qa = window.__qa;
    return {
      title: document.title,
      canvas: !!document.querySelector("canvas"),
      fishReady: !!(window.FishWorld && window.FishWorld.ready),
      fishCount: window.FishWorld.fish.length,
      whales: g.whaleSharks.length,
      pods: g.dolphinPods.map((x) => x.members.length),
      dolphins: g.dolphins.length,
      hasShowcaseStep: typeof qa.showcaseStep === "function",
      hasBeacon: typeof qa.beaconState === "function",
      hasAutoWalk: typeof qa.autoWalkTo === "function",
    };
  });
  console.log("PACK_RESULT", JSON.stringify(r));
  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
