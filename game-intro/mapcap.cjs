const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');
const URL = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ headless: true,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-sandbox','--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });
  // open map, keep animation running so canvas draws
  await page.evaluate(() => { const q=window.__qa; q.freeze(false); });
  await page.keyboard.press('m');
  await sleep(1200);
  await page.screenshot({ path: path.join(SHOTS,'03_world_map.png'), timeout: 120000 });
  console.log('SHOT 03_world_map');
  await browser.close();
})();
