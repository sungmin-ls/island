// 正式录制：4 个精彩片段并行逐帧录制（24fps，1280x720）
// seg1 浮潜鱼群 / seg2 深潜珊瑚 / seg3 帆船航行 / seg4 海龟环绕
const path = require("path");
const fs = require("fs");
const { chromium } = require("C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright");

const BASE = "file:///" + path.resolve("D:/island/海岛游戏-20261203/海岛游戏/index.html").replace(/\\/g, "/");
const ROOT = path.join(__dirname, "frames_live");
const FPS = 24;
const N = 84; // 每段 84 帧 = 3.5s
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const SEGS = [
  { id: "reef", demo: "reef", extraWait: 0 },
  { id: "dive", demo: "dive", extraWait: 3500 }, // 等 demo 内 2.6s 鱼群搬迁完成
  { id: "sail", demo: "sail", extraWait: 0 },
  { id: "turtle", demo: "turtle", extraWait: 0 },
];

const PAGE_LOOP = (cfg) => {
  // 在页面上下文执行：初始化场景 → 逐帧（运动钩子 + tick + 抓帧）
  return (async () => {
    const q = window.__qa;
    const canvas = document.querySelector("canvas");
    const T = 1000 / 24;

    // ---- 场景初始化 ----
    if (cfg.seg === "reef") {
      const f = (window.FishWorld.fish.find((x) => x.sp.id === "clownfish") || window.FishWorld.fish[0]);
      const s = f.school, p = f.node.position;
      const x = s.x + 4.2, z = s.z + 4.2;
      q.set(x, z, Math.min(-0.8, (p.y || -1.2) + 0.6), "swim");
      q.cam(Math.atan2(-(s.x - x), -(s.z - z)));
      q.pitch(0.1);
      q.key("w", true);
    } else if (cfg.seg === "dive") {
      // demo=dive 已就位（含氧气瓶）；朝珊瑚方向缓速前进
      const g = q.get();
      q.key("w", true);
      q.pitch(-0.04);
    } else if (cfg.seg === "sail") {
      q.key("w", true); // 从静止加速起航，尾浪逐渐展开
    } else if (cfg.seg === "turtle") {
      // demo=turtle 已设 turtleWatch；仅缓慢环绕
    }

    // ---- 每帧运动钩子 ----
    const motion = (i) => {
      if (cfg.seg === "dive") {
        if (i === 26) q.pitch(0.02); // 先缓降后回平
      } else if (cfg.seg === "turtle") {
        const st = q.turtleState();
        if (st) st.orbit = (st.orbit || 0.72) + 0.0052; // 慢速环绕运镜
      }
    };

    const out = [];
    for (let i = 0; i < cfg.N; i++) {
      motion(i);
      window.__tick(T);
      out.push(canvas.toDataURL("image/jpeg", 0.82).split(",")[1]);
    }
    return { frames: out, err: window.__rafErr || null };
  })();
};

const INIT_SCRIPT = () => {
  const origGet = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (t, a) {
    if (/webgl/i.test(String(t))) a = Object.assign({}, a || {}, { preserveDrawingBuffer: true, antialias: false });
    return origGet.call(this, t, a);
  };
  const queue = [];
  window.__rafQueue = queue;
  window.requestAnimationFrame = (cb) => { queue.push(cb); return queue.length; };
  window.cancelAnimationFrame = () => {};
  let vt = 1000;
  Object.defineProperty(performance, "now", { value: () => vt, configurable: true, writable: true });
  window.__tick = (dt) => { vt += dt; const l = queue.splice(0, queue.length); for (const cb of l) { try { cb(vt); } catch (e) { window.__rafErr = String(e); } } };
};

(async () => {
  fs.rmSync(ROOT, { recursive: true, force: true });
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--allow-file-access-from-files",
      "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows",
      "--disable-features=CalculateNativeWinOcclusion"],
  });

  const t0 = Date.now();
  const results = await Promise.all(SEGS.map(async (seg) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on("pageerror", (e) => console.log(`[${seg.id}] PAGEERR:`, String(e).slice(0, 200)));
    await page.addInitScript(INIT_SCRIPT);
    await page.goto(`${BASE}?demo=${seg.demo}`, { waitUntil: "domcontentloaded", timeout: 60000 });
    for (let i = 0; i < 40; i++) {
      await page.evaluate(() => { for (let k = 0; k < 3; k++) window.__tick(1000 / 24); });
      const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
      if (s.qa && s.fw) break;
      await sleep(120);
    }
    if (seg.extraWait) await sleep(seg.extraWait);

    const t1 = Date.now();
    const r = await page.evaluate(PAGE_LOOP, { seg: seg.id, N });
    const dir = path.join(ROOT, seg.id);
    fs.mkdirSync(dir, { recursive: true });
    r.frames.forEach((b64, i) => fs.writeFileSync(path.join(dir, `f_${String(i + 1).padStart(4, "0")}.jpg`), Buffer.from(b64, "base64")));
    console.log(`[${seg.id}] ${r.frames.length} frames in ${((Date.now() - t1) / 1000).toFixed(0)}s, err=${r.err}`);
    await page.close();
    return seg.id;
  }));

  console.log(`ALL DONE in ${((Date.now() - t0) / 1000).toFixed(0)}s:`, results.join(","));
  fs.writeFileSync(path.join(ROOT, "meta.json"), JSON.stringify({ fps: FPS, perSeg: N, segs: SEGS.map((s) => s.id) }));
  await browser.close();
})().catch((e) => console.error("FATAL", String(e).slice(0, 600)));
