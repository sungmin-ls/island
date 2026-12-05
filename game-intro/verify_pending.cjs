const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const FILE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding"],
  });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 220)));

  // ---- 1) F8 俯瞰：主角定位信标 ----
  await p.goto(FILE + "?demo=aerial", { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => !!(window.__qa && window.__qa.beaconState));
    if (ok) break;
    await sleep(1000);
  }
  await sleep(600); // 让 animate 跑几帧，updatePlayerBeacon 才会显示
  const before = await p.evaluate(() => ({ state: window.__qa.beaconState(), screen: window.__qa.beaconScreen() }));
  console.log("BEACON_BEFORE", JSON.stringify(before));

  // 真实鼠标点击信标（mousedown + click 同坐标，通过拖拽阈值）
  const sx = before.screen.x, sy = before.screen.y;
  await p.mouse.move(sx, sy);
  await p.mouse.down();
  await p.mouse.up();
  await sleep(400);
  const after = await p.evaluate(() => ({
    state: window.__qa.beaconState(),
    camDist: +window.__qa.camera.position.distanceTo(window.__qa.player.position).toFixed(2),
  }));
  console.log("BEACON_AFTER", JSON.stringify(after));
  const settled = await p.evaluate(() => {
    const qa = window.__qa, st = qa.get(), c = qa.camera.position;
    const cam = qa.settleCamera(120); // 确定性推进 120 帧，绕开 headless 的 rAF 节流
    return { cam, distXZ: +Math.hypot(c.x - st.x, c.z - st.z).toFixed(2),
      dist3: +Math.hypot(c.x - st.x, c.y - st.y, c.z - st.z).toFixed(2) };
  });
  console.log("CAMERA_SETTLED", JSON.stringify(settled));

  // ---- 2) 自动寻路提示条可见性 ----
  await p.goto(FILE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => !!(window.__qa && window.__qa.clickables));
    if (ok) break;
    await sleep(1000);
  }
  const banner = await p.evaluate(() => {
    const qa = window.__qa;
    const labels = qa.clickables().map((c) => c.label);
    const label = labels[0];
    const started = qa.autoWalkTo(label);
    const el = document.getElementById("autowalk");
    const cs = getComputedStyle(el);
    const shown = {
      label, started,
      display: cs.display, opacity: cs.opacity, visibility: cs.visibility,
      text: el.textContent, hasOn: el.classList.contains("on"),
      inlineDisplay: el.style.getPropertyValue("display"),
      walk: qa.autoWalkState(),
    };
    qa.set(0, 0, undefined, "walk"); // 主动打断自动寻路
    const cs2 = getComputedStyle(el);
    const hidden = { display: cs2.display, opacity: cs2.opacity, text: el.textContent, walk: qa.autoWalkState() };
    return { shown, hidden };
  });
  console.log("BANNER", JSON.stringify(banner));

  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
