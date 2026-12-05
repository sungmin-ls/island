const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const results = {};

  // ---- 测试1：外海下船（demo=sail）----
  {
    const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(BASE + '?demo=sail', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
    await sleep(2500);
    const r = await page.evaluate(() => {
      const q = window.__qa;
      const before = q.get();
      q.board(); // 下船
      const after = q.get();
      // 游一段
      q.cam(0); q.key('w', true);
      for (let i = 0; i < 120; i++) q.step(0.016, 1);
      q.key('w', false);
      const moved = q.get();
      return {
        beforeMode: before.mode,
        afterMode: after.mode,
        afterGround: +q.ground(after.x, after.z).toFixed(2),
        afterVest: null,
        movedDist: +Math.hypot(moved.x - after.x, moved.z - after.z).toFixed(2),
        movedMode: moved.mode,
      };
    });
    results.openSeaDisembark = { ...r, errors: errs };
    await page.close();
  }

  // ---- 测试2：岸边停靠下船（demo=docked，靠岸场景）----
  {
    const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(BASE + '?demo=docked', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
    await sleep(2500);
    const r = await page.evaluate(() => {
      const q = window.__qa;
      // 直接把主角放到已停靠帆船的座位（模拟已上船）
      const st = q.get().boat;
      q.set(st.x, st.z, 0.6, 'sail');
      q.board(); // 下船
      const after = q.get();
      q.cam(0); q.key('w', true);
      for (let i = 0; i < 120; i++) q.step(0.016, 1);
      q.key('w', false);
      const moved = q.get();
      return {
        afterMode: after.mode,
        afterGround: +q.ground(after.x, after.z).toFixed(2),
        afterSurface: after.surface,
        movedDist: +Math.hypot(moved.x - after.x, moved.z - after.z).toFixed(2),
        movedMode: moved.mode,
      };
    });
    results.dockedDisembark = { ...r, errors: errs };
    await page.close();
  }

  // ---- 测试3：地图主角标记可点击 ----
  {
    const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));
    await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
    await sleep(2500);
    // 打开地图，读取主角在地图画布上的坐标（通过 mapXY 逻辑复算：从 QA 拿 playerX/Z + 暴露的地图参数）
    const r = await page.evaluate(() => {
      const q = window.__qa;
      q.set(35, -20, 1, 'walk'); // 放到一个岛屿外的位置
      // 打开地图（通过 M 键）
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
      const before = q.get();
      return { mapOpen: document.getElementById('map').classList.contains('open'), px: before.x, pz: before.z };
    });
    await sleep(400);
    // 从页面读取 mapXY 计算主角屏幕坐标（mapXY 未暴露，用 canvas bounding + 内部变量推算：通过 eval 访问闭包变量不可行）
    // 改用：在页面上钩住 mapHit 的命中——通过遍历画布像素找到红色箭头附近点击。简化：调用内部测试钩子不存在，直接模拟点击 canvas 中心偏移搜索
    // 通过读取 __qa 暴露的 map 参数（若无），用 canvas 尺寸与 VIEW 常量推算
    const mapInfo = await page.evaluate(() => {
      const cv = document.getElementById('mapCv');
      const b = cv.getBoundingClientRect();
      return { left: b.left, top: b.top, w: b.width, h: b.height };
    });
    // 扫描一小片区域点击，找到触发“我的位置”提示的点；这里用鼠标移动扫描 mapTip 文本
    let hit = null;
    outer:
    for (let fy = 0.15; fy <= 0.85; fy += 0.05) {
      for (let fx = 0.15; fx <= 0.85; fx += 0.05) {
        const x = mapInfo.left + mapInfo.w * fx;
        const y = mapInfo.top + mapInfo.h * fy;
        await page.mouse.move(x, y);
        const tip = await page.evaluate(() => document.getElementById('mapTip').textContent);
        if (tip && tip.indexOf('我的位置') >= 0) { hit = { x, y, tip }; break outer; }
      }
    }
    let afterClick = null;
    if (hit) {
      await page.mouse.click(hit.x, hit.y);
      await sleep(300);
      afterClick = await page.evaluate(() => ({ mapOpen: document.getElementById('map').classList.contains('open'), mode: window.__qa.get().mode }));
    }
    results.mapPlayerClick = { opened: r.mapOpen, playerPos: [r.px, r.pz], hit, afterClick, errors: errs };
    await page.close();
  }

  console.log(JSON.stringify(results, null, 2));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
