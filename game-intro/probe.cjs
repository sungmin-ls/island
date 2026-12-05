const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox', '--no-sandbox', '--disable-dev-shm-usage'
    ]
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0, 200)); });
  page.on('pageerror', e => errors.push('PAGEERR ' + e.message.slice(0, 200)));

  const url = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });

  // wait for FishWorld ready
  try {
    await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  } catch (e) {
    console.log('READY_TIMEOUT', e.message.slice(0, 100));
  }

  const info = await page.evaluate(() => ({
    ready: window.FishWorld && window.FishWorld.ready,
    fishCount: window.FishWorld ? window.FishWorld.fish.length : -1,
    species: window.FishWorld ? window.FishWorld.species.map(s => ({ id: s.id, n: s.n, rar: s.rar, hab: s.hab })) : [],
    qa: !!window.__qa,
    islands: window.__qa ? window.__qa.routes().islands : [],
    fw: window.__qa ? window.__qa.fw() : null,
    loading: document.getElementById('loading') ? document.getElementById('loading').style.display : 'n/a'
  }));
  console.log('INFO=' + JSON.stringify(info, null, 2));
  console.log('ERRORS=' + JSON.stringify(errors));

  await browser.close();
})();
