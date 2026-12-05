const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 900, height: 560 } });
  const errs = new Set();
  page.on('pageerror', e => errs.add(String(e)));
  await page.goto(BASE + '?demo=sail', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__qa && window.FishWorld && window.FishWorld.ready, { timeout: 60000 });
  await sleep(4000); // 让 HERO 模型加载完
  const heroReady = await page.evaluate(() => {
    // HERO 没暴露到 QA，用 holdInfo 间接或直接看是否有 ready 暴露
    return { get: window.__qa.get(), hasHeroQA: 'hero' in window.__qa };
  });
  console.log('HERO check:', JSON.stringify(heroReady));

  // 真实按 E 下船
  await page.keyboard.press('e');
  await sleep(600);
  let s1 = await page.evaluate(() => window.__qa.get());
  console.log('after E:', JSON.stringify({ mode: s1.mode, x: +s1.x.toFixed(2), y: +s1.y.toFixed(2), z: +s1.z.toFixed(2), ground: 0 }));

  // 真实按 W 游泳 2 秒
  await page.keyboard.down('w');
  await sleep(2000);
  await page.keyboard.up('w');
  let s2 = await page.evaluate(() => window.__qa.get());
  console.log('after W:', JSON.stringify({ mode: s2.mode, x: +s2.x.toFixed(2), y: +s2.y.toFixed(2), z: +s2.z.toFixed(2) }));

  // 真实按 Shift 下潜 2 秒（看能否深潜）
  await page.keyboard.down('Shift');
  await sleep(2000);
  await page.keyboard.up('Shift');
  let s3 = await page.evaluate(() => window.__qa.get());
  console.log('after Shift:', JSON.stringify({ mode: s3.mode, y: +s3.y.toFixed(2) }));

  console.log('PAGE ERRORS:', JSON.stringify([...errs]));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
