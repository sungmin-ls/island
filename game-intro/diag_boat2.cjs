const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  for (const demo of ['sail', 'row']) {
    const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
    page.on('pageerror', e => console.log('PAGEERR', String(e)));
    await page.goto(BASE + '?demo=' + demo, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => {
      const q = window.__qa;
      const log = [];
      const snap = (tag) => { const s = q.get(); log.push({ tag, mode: s.mode, x: +s.x.toFixed(2), z: +s.z.toFixed(2), y: +s.y.toFixed(2), ground: +q.ground(s.x, s.z).toFixed(2), surface: s.surface }); };
      snap('aboard');
      q.board(); // 下船
      snap('after-disembark');
      // 尝试往深水游：任选四个方向各走一段，看是否任一方向能进入 swim
      const dirs = [0, Math.PI/2, Math.PI, Math.PI*1.5];
      for (const d of dirs) {
        q.set(q.get().x, q.get().z, undefined, q.get().mode); // 保持
        q.cam(d);
        q.key('w', true);
        for (let i = 0; i < 250; i++) q.step(0.016, 1);
        q.key('w', false);
        snap('walk-d' + d.toFixed(1));
      }
      return log;
    });
    console.log('=== ' + demo + ' ===');
    console.log(JSON.stringify(r, null, 2));
    await page.close();
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
