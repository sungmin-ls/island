const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');
const URL = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// species cards to capture (hand-painted illustrations)
const SPECIES = ['clownfish','lionfish','shark','anglerfish','manta','sea-turtle','sea-hare','brain-coral','rose-coral','puffer'];

(async () => {
  const browser = await chromium.launch({ headless: true,
    args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-sandbox','--disable-dev-shm-usage'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });
  // put player on land so fish showcase is skipped; mark all seen
  await page.evaluate(() => {
    const q=window.__qa; q.set(0,28,undefined,'walk'); q.cam(0.4); q.snapCam();
    if(window.hxUI&&window.hxUI.save){ /* nothing */ }
  });

  for (const id of SPECIES) {
    await page.evaluate((sid) => {
      const ui=window.hxUI;
      ui.closeModals && ui.closeModals();
      ui.showSpeciesCard(sid);
    }, id);
    await sleep(1600); // wait for card render (spCardAt 160ms + fish image)
    await page.screenshot({ path: path.join(SHOTS,'card_'+id+'.png'), timeout: 120000 });
    console.log('SHOT card_'+id);
    await page.evaluate(() => { if(window.hxUI) window.hxUI.closeSpecies(); });
    await sleep(300);
  }
  await browser.close();
  console.log('DONE');
})();
