const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const URL = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
  page.on('pageerror', e => console.log('PAGEERR', String(e)));
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
  await page.waitForTimeout(1500);

  const r = await page.evaluate(() => {
    const q = window.__qa;
    const log = [];
    const snap = (tag) => { const s = q.get(); log.push({ tag, mode: s.mode, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: +s.y.toFixed(2), ground: +q.ground(s.x, s.z).toFixed(2), surface: s.surface, boat: { ...s.boat } && { x: +s.boat.x.toFixed(1), z: +s.boat.z.toFixed(1), docked: s.boat.docked } }); };
    // 1) 主角到码头海边，召唤帆船
    q.set(18, 44, undefined, 'walk');
    snap('start');
    q.call('sail');
    for (let i = 0; i < 600; i++) q.step(0.016, 1); // 等船靠岸
    snap('after-call');
    // 2) 上船
    q.board();
    snap('aboard');
    // 3) 下船
    q.board();
    snap('after-disembark');
    // 4) 尝试往深水游：朝外海方向按 W 走
    q.cam(Math.PI); // 面朝 -z（外海）
    q.key('w', true);
    for (let i = 0; i < 300; i++) q.step(0.016, 1);
    q.key('w', false);
    snap('after-swim-try');
    return log;
  });
  console.log(JSON.stringify(r, null, 2));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
