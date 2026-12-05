const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.SHOTS === "1";

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"],
  });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 220)));
  await p.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const s = await p.evaluate(() => ({ qa: !!window.__qa, g: !!window.__giantDebug }));
    if (s.qa && s.g) break;
    await sleep(1000);
  }
  const info = await p.evaluate(() => {
    const g = window.__giantDebug;
    const w = g.whaleSharks[0];
    const d = g.dolphins[0];
    const wb = w.mesh.children[0].geometry.attributes.position.count;
    const db = d.mesh.children[0].geometry.attributes.position.count;
    window.__qa.freeze(true);
    return {
      whales: g.whaleSharks.length,
      pods: g.dolphinPods.map((x) => x.members.length),
      dolphins: g.dolphins.length,
      whaleVerts: wb,
      dolphinVerts: db,
      whaleChildren: w.mesh.children.length,
      dolphinChildren: d.mesh.children.length,
    };
  });
  console.log("INFO", JSON.stringify(info));

  if (SHOTS) {
    await p.evaluate(() => {
      const g = window.__giantDebug;
      const qa = window.__qa;
      const m = g.whaleSharks[0].mesh;
      const w = m.position, yaw = m.rotation.y;
      const side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
      const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      qa.camera.position.set(w.x + side.x * 17 + fwd.x * 2, w.y + 3.2, w.z + side.z * 17 + fwd.z * 2);
      qa.camera.lookAt(w.x, w.y, w.z);
      qa.renderStats();
    });
    await p.screenshot({ path: "D:/island/海岛游戏-20261203/海岛游戏/game-intro/verify_whale_new.png", timeout: 60000 });
  }

  if (SHOTS) {
    await p.evaluate(() => {
      const g = window.__giantDebug;
      const qa = window.__qa;
      const pod = g.dolphinPods[2], m = pod.members;
      const c = m.reduce((a, d) => a.add(d.mesh.position), new THREE.Vector3()).multiplyScalar(1 / m.length);
      const rx = Math.cos(pod.ang), rz = Math.sin(pod.ang);
      qa.camera.position.set(c.x + rx * 15, c.y + 2.6, c.z + rz * 15);
      qa.camera.lookAt(c.x, c.y, c.z);
      qa.renderStats();
    });
    await p.screenshot({ path: "D:/island/海岛游戏-20261203/海岛游戏/game-intro/verify_dolphin_new.png", timeout: 60000 });
  }

  console.log("ERRORS", errs.length, JSON.stringify(errs.slice(0, 5)));
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
