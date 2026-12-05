const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
  const errs = new Set();
  page.on('pageerror', e => errs.add(String(e)));
  await page.goto(BASE + '?demo=docked', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const q = window.__qa;
    const log = [];
    const snap = (tag) => { const s = q.get(); log.push({ tag, mode: s.mode, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: +s.y.toFixed(2), ground: +q.ground(s.x, s.z).toFixed(2), surface: s.surface }); };
    snap('docked-on-shore');
    q.board(); snap('aboard-sail');
    // 开船到外海：按 W + 空格加速 5 秒
    q.key('w', true);
    for (let i = 0; i < 320; i++) q.step(0.016, 1);
    q.key('w', false);
    snap('sailed-out');
    q.board(); snap('after-disembark');
    // 现在尝试游泳：朝几个方向按 W，看位置是否变化、mode 是否 swim
    const before = q.get();
    q.cam(0); q.key('w', true);
    for (let i = 0; i < 200; i++) q.step(0.016, 1);
    q.key('w', false);
    snap('swim-w-then');
    return { log, moved: Math.hypot(q.get().x - before.x, q.get().z - before.z).toFixed(2) };
  });
  console.log(JSON.stringify(r, null, 2));
  console.log('PAGE ERRORS:', JSON.stringify([...errs], null, 2));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
