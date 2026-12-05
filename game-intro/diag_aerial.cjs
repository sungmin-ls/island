const path = require('path');
const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const BASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 500 } });
  page.on('pageerror', e => console.log('PAGEERR:', String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE:', m.text().slice(0, 200)); });
  await page.goto(BASE + '?demo=aerial', { waitUntil: 'domcontentloaded', timeout: 60000 });
  for (let i = 0; i < 12; i++) {
    await new Promise(r => setTimeout(r, 2500));
    const s = await page.evaluate(() => ({ qa: !!window.__qa, fw: !!(window.FishWorld && window.FishWorld.ready), title: document.title }));
    console.log(i, JSON.stringify(s));
    if (s.qa && s.fw) break;
  }
  await browser.close();
})().catch(e => console.error('FATAL', String(e).slice(0, 400)));
