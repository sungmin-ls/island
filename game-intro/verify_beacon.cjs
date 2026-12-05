const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOTS = path.resolve(__dirname, 'shots');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(BASE + '?demo=aerial', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready) }));
    if (s.qa && s.fw) break;
    await sleep(2500);
  }
  await sleep(5000);
  // 俯瞰界面截图（信标应可见）
  await page.screenshot({ path: path.join(SHOTS, 'beacon_aerial.png'), timeout: 120000 });
  const st1 = await page.evaluate(() => ({ mode: window.__qa.get().mode, aerial: document.body.classList.contains('aerial') }));
  console.log('AERIAL:', JSON.stringify(st1));

  // 投影信标（主角位置）到屏幕坐标并点击
  const clickPos = await page.evaluate(() => {
    const cam = window.__qa.camera;
    const v = new (cam.position.constructor)(window.__qa.get().x, 2.5, window.__qa.get().z);
    v.project(cam);
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  });
  console.log('CLICK AT:', JSON.stringify(clickPos));
  await page.mouse.click(clickPos.x, clickPos.y);
  await sleep(800);
  const st2 = await page.evaluate(() => ({ aerial: document.body.classList.contains('aerial'), beaconVisible: !!window.playerBeacon ? window.playerBeacon.visible : 'hidden-not-exposed' }));
  console.log('AFTER CLICK:', JSON.stringify(st2));
  await page.screenshot({ path: path.join(SHOTS, 'beacon_follow.png'), timeout: 120000 });
  console.log('ERRORS:', JSON.stringify(errs));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
