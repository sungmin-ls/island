const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');
const URLBASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// each entry: [output name, demo param, extra setup]
const SCENES = [
  ['play_snorkel', 'snorkel', null],
  ['play_dive', 'dive', null],
  ['play_fishing', 'fish', null],
  ['play_sailing', 'sail', null],
  ['play_rowing', 'row', null],
  ['play_night', 'night', null],
  ['play_island_info', 'info', null],
  ['play_villa', 'villa-view', null],
];

(async () => {
  const browser = await chromium.launch({ headless: true,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-sandbox','--disable-dev-shm-usage'] });
  const errors = [];
  for (const [name, demo, extra] of SCENES) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => errors.push(name + ' ' + e.message.slice(0,120)));
    await page.goto(URLBASE + '?demo=' + demo, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
    await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });
    await sleep(3200); // let demo setup + fish relocation settle, animation running
    if (extra) await page.evaluate(extra);
    await page.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 120000 });
    console.log('SHOT ' + name);
    await page.close();
  }
  console.log('ERRORS=' + JSON.stringify(errors));
  await browser.close();
  console.log('DONE');
})();
