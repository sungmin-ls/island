const fs = require("fs");
const path = require("path");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");
const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const b = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files"],
  });
  const p = await b.newPage({ viewport: { width: 800, height: 450 } });
  await p.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });
  for (let i = 0; i < 40; i++) {
    const ok = await p.evaluate(() => !!window.__qa && !!window.__giantDebug);
    if (ok) break;
    await sleep(1000);
  }
  const shots = [
    { file: "verify_whale_final.png", kind: "whale" },
    { file: "verify_dolphin_final.png", kind: "dolphin" },
  ];
  for (const s of shots) {
    const data = await p.evaluate((kind) => {
      const qa = window.__qa, g = window.__giantDebug;
      qa.freeze(true);
      if (kind === "whale") {
        const m = g.whaleSharks[0].mesh, w = m.position, yaw = m.rotation.y;
        const side = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        qa.camera.position.set(w.x + side.x * 18 + fwd.x * 2, w.y + 3.4, w.z + side.z * 18 + fwd.z * 2);
        qa.camera.lookAt(w.x, w.y, w.z);
      } else {
        const pod = g.dolphinPods[2], m = pod.members;
        const c = m.reduce((a, d) => a.add(d.mesh.position), new THREE.Vector3()).multiplyScalar(1 / m.length);
        const rx = Math.cos(pod.ang), rz = Math.sin(pod.ang);
        qa.camera.position.set(c.x + rx * 16, c.y + 3.0, c.z + rz * 16);
        qa.camera.lookAt(c.x, c.y, c.z);
      }
      qa.renderStats();
      const c = document.querySelector("canvas");
      return c.toDataURL("image/png");
    }, s.kind);
    fs.writeFileSync(path.join("D:/island/海岛游戏-20261203/海岛游戏/game-intro", s.file), Buffer.from(data.split(",")[1], "base64"));
    console.log("SAVED", s.file);
  }
  await b.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 500)));
