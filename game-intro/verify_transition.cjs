const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/") + "?demo=snorkel";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  });
  const p = await b.newPage({ viewport: { width: 640, height: 360 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 220)));
  await p.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const s = await p.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(1000);
  }
  const r = await p.evaluate(() => {
    const qa = window.__qa, FW = window.FishWorld;
    qa.freeze(true);
    const id = Object.keys(FW.templates).find((x) => FW.fish.some((f) => f.sp.id === x));
    const ok = FW.showSpecies(id);
    if (!ok) return { ok, id };
    const grown = qa.showcaseStep(1 / 60, 45);
    FW.showcase.hold = true;
    qa.showcaseStep(1 / 60, 20);
    FW.releaseShowcase();
    const frames = [];
    for (let i = 0; i < 70; i++) frames.push(qa.showcaseStep(1 / 60, 1));
    const dist = (a, c) => Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
    let maxJump = 0;
    for (let i = 1; i < frames.length; i++) maxJump = Math.max(maxJump, dist(frames[i - 1].focus, frames[i].focus));
    return {
      ok, id,
      grownFocus: grown.focus,
      grownScale: grown.scales[0],
      release: [0, 12, 24, 36, 48].map((i) => frames[i]).filter(Boolean).map((f) => ({ show: f.show, releasing: f.releasing, t: f.releaseT, focus: f.focus, scale: f.scales[0] })),
      maxJump: +maxJump.toFixed(3),
    };
  });
  console.log("RESULT", JSON.stringify(r));
  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
