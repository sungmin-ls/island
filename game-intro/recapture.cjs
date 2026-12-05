const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');
const URLBASE = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function openScene(browser, demo) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const url = demo ? URLBASE + '?demo=' + demo : URLBASE;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });
  await sleep(1500); // let DEMO setup settle
  return page;
}

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox', '--no-sandbox', '--disable-dev-shm-usage']
  });

  // --- Fish closeups (fresh page, no map modal) ---
  {
    const page = await openScene(browser);
    async function shot(name, setup) {
      await page.evaluate(setup);
      await sleep(200);
      await page.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 120000 });
      console.log('SHOT ' + name);
    }
    const ids = ['clownfish', 'lionfish', 'shark', 'puffer', 'butterfly-fish', 'animated-fish', 'anglerfish', 'swordfish'];
    for (const id of ids) {
      await shot('fish_' + id, (fid) => {
        const q = window.__qa; q.freeze(false);
        if (window.hxUI) window.hxUI.closeModals && window.hxUI.closeModals();
        const r = q.toFish(fid);
        q.snapCam(); q.step(0.016, 3); q.freeze(true);
        return r;
      }, id);
    }
    await page.close();
  }

  // --- Turtle observation via DEMO ---
  {
    const page = await openScene(browser, 'turtle');
    await page.evaluate(() => {
      const q = window.__qa;
      q.turtleView(0.72, 0.28, 0.85);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, 'animal_sea_turtle.png'), timeout: 120000 });
    console.log('SHOT animal_sea_turtle');
    await page.close();
  }

  // --- Manta: use QA to position camera near a ray ---
  {
    const page = await openScene(browser);
    const ok = await page.evaluate(() => {
      const q = window.__qa;
      const dbg = window.__turtleDebug;
      // hares/rays are in scene; find a manta mesh by scanning scene for userData or geometry
      let manta = null;
      q.scene.traverse(o => {
        if (o.isMesh && !manta && o.geometry && /ray|manta/i.test(o.name || '')) manta = o;
      });
      return { hasDbg: !!dbg, manta: !!manta };
    });
    console.log('MANTA_DBG=' + JSON.stringify(ok));
    // fallback: just dive near outer reef where mantas orbit
    await page.evaluate(() => {
      const q = window.__qa; q.freeze(false);
      q.set(70, -78, -7, 'swim'); q.cam(1.1); q.pitch(-0.06); q.snapCam();
      q.step(0.016, 3); q.freeze(true);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, 'animal_manta.png'), timeout: 120000 });
    console.log('SHOT animal_manta');
    await page.close();
  }

  // --- Sea hare / coral garden: deep dive with tank ---
  {
    const page = await openScene(browser);
    await page.evaluate(() => {
      const q = window.__qa; q.freeze(false);
      q.set(58, -60, -11, 'swim'); q.cam(0.3); q.pitch(-0.15); q.snapCam();
      q.step(0.016, 3); q.freeze(true);
    });
    await sleep(300);
    await page.screenshot({ path: path.join(SHOTS, 'animal_coral_garden.png'), timeout: 120000 });
    console.log('SHOT animal_coral_garden');
    await page.close();
  }

  await browser.close();
  console.log('DONE');
})();
