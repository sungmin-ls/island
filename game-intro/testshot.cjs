const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');

const URL = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox', '--no-sandbox', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  // hide FPS/debug UI for clean shots
  await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });

  const t0 = Date.now();

  // Shot A: player standing on main island looking at sea
  await page.evaluate(() => {
    const q = window.__qa;
    q.freeze(false);
    q.set(0, 0, 40, 'walk');       // x,z,y,mode
    q.cam(0.4); q.pitch(-0.08);
    q.snapCam();
    q.step(0.016, 3);
    q.freeze(true);
  });
  await page.screenshot({ path: path.join(SHOTS, 'test_a.png'), timeout: 120000 });

  // Shot B: to a clownfish
  const rid = await page.evaluate(() => {
    const q = window.__qa;
    q.freeze(false);
    const id = q.toFish('clownfish');
    q.step(0.016, 3);
    q.freeze(true);
    return id;
  });
  await page.screenshot({ path: path.join(SHOTS, 'test_b.png'), timeout: 120000 });
  console.log('rid=' + rid);

  console.log('elapsed=' + ((Date.now() - t0) / 1000).toFixed(1) + 's');
  await browser.close();
})();
