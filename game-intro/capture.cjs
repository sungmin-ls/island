const { chromium } = require('C:/Users/LS/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright');
const path = require('path');
const fs = require('fs');

const URL = 'file:///' + path.resolve('D:/island/海岛游戏-20261203/海岛游戏/index.html').replace(/\\/g, '/');
const SHOTS = 'D:/island/海岛游戏-20261203/海岛游戏/game-intro/shots';

const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--disable-gpu-sandbox', '--no-sandbox', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERR ' + e.message.slice(0, 160)));
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.FishWorld && window.FishWorld.ready, { timeout: 90000 });
  await page.addStyleTag({ content: '#fps{display:none!important} #touch{display:none!important}' });

  async function shot(name, setup, arg) {
    await page.evaluate(setup, arg);
    await sleep(250); // let a few frames render
    await page.screenshot({ path: path.join(SHOTS, name + '.png'), timeout: 120000 });
    console.log('SHOT ' + name);
  }

  // ---------- 地图展示 ----------
  // 主岛全景：站在主岛岸边高处俯瞰水屋与栈桥
  await shot('01_main_island', () => {
    const q = window.__qa; q.freeze(false);
    q.set(0, 28, undefined, 'walk'); // x,z on island edge
    q.cam(-0.6); q.pitch(-0.12); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });
  // 高空俯瞰主岛（setCam 精确构图）
  await shot('02_aerial', () => {
    const q = window.__qa; q.freeze(true);
    q.setCam([46, 42, 46], [0, 2, 0]);
    q.renderStats();
  });
  // 世界地图 UI
  await shot('03_world_map', () => {
    const q = window.__qa; q.freeze(true);
    q.setCam([46, 42, 46], [0, 2, 0]); q.renderStats();
    if (!window.hxUI) return;
    window.hxUI.closeModals && window.hxUI.closeModals();
    // toggle game map via key handler
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
  });

  // ---------- 物种展示 ----------
  // 图鉴界面
  await shot('04_codex', () => {
    if (window.hxUI) window.hxUI.openBag('dex');
  });
  // 鱼特写：用 toFish 靠近后 snapCam
  const fishIds = ['clownfish', 'lionfish', 'shark', 'puffer', 'butterfly-fish', 'manta', 'sea-turtle'];
  for (const id of fishIds) {
    await shot('fish_' + id, (fid) => {
      const q = window.__qa; q.freeze(false);
      if (window.hxUI) window.hxUI.closeModals && window.hxUI.closeModals();
      const r = q.toFish(fid);
      if (!r) { q.set(60, -70, -6, 'swim'); }
      q.snapCam(); q.step(0.016, 3); q.freeze(true);
      return r;
    }, id);
  }

  // ---------- 玩法 ----------
  // 浮潜（水面）
  await shot('05_snorkel', () => {
    const q = window.__qa; q.freeze(false);
    if (window.hxUI) window.hxUI.closeModals && window.hxUI.closeModals();
    q.set(55, -50, -0.7, 'swim'); q.cam(0.5); q.pitch(-0.05); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });
  // 深潜氧气瓶
  await shot('06_deepdive', () => {
    const q = window.__qa; q.freeze(false);
    q.set(60, -70, -8, 'swim'); q.cam(0.8); q.pitch(-0.1); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });
  // 钓鱼
  await shot('07_fishing', () => {
    const q = window.__qa; q.freeze(false);
    q.set(0, 40, undefined, 'walk'); q.cam(0.5); q.pitch(-0.1); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });
  // 帆船
  await shot('08_sailing', () => {
    const q = window.__qa; q.freeze(false);
    q.set(20, -20, -0.2, 'sail'); q.cam(0.6); q.pitch(-0.02); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });
  // 划艇
  await shot('09_rowing', () => {
    const q = window.__qa; q.freeze(false);
    q.set(25, -25, -0.2, 'row'); q.cam(0.7); q.pitch(-0.02); q.snapCam();
    q.step(0.016, 3); q.freeze(true);
  });

  console.log('ERRORS=' + JSON.stringify(errors));
  await browser.close();
})();
