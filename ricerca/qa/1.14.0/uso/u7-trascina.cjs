// QA indipendente 1.14.0: trascinamento orizzontale del dito sul minigrafico (390, tocco, CDP Input.dispatchTouchEvent).
// Il riquadro dei valori segue il dito? Confronto con il grafico del dettaglio (#athChart, svg.ts con touch-action: pan-y).
// Uso: BASE=http://127.0.0.1:8841/ NODE_PATH=$(npm root -g) node u7-trascina.cjs
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8841/';
(async () => {
  const br = await chromium.launch();
  const cx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await cx.addInitScript(() => { localStorage.setItem('sm.introSeen', 'true'); });
  const p = await cx.newPage(); await p.goto(BASE + '#ath'); await p.waitForSelector('#athTable tr.athr'); await p.waitForTimeout(500);
  const cdp = await cx.newCDPSession(p);
  const drag = async (sel, tipSel) => {
    await p.locator(sel).scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
    const b = await p.locator(sel).boundingBox(); const y = b.y + b.height * 0.5; const seen = [];
    const sy0 = await p.evaluate(() => scrollY);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x + b.width * 0.2, y }] });
    for (let i = 1; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + b.width * (0.2 + i * 0.05), y }] }); await p.waitForTimeout(40);
      seen.push(await p.evaluate((s) => { const t = document.querySelector(s); return t && !t.hidden ? (t.innerText.match(/\d\d\/\d\d\/\d{4}/) || [''])[0] : '-'; }, tipSel));
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const sy1 = await p.evaluate(() => scrollY);
    return `${[...new Set(seen)].length} date diverse (${seen.join(' ')}), scorrimento della pagina ${sy1 - sy0} px`;
  };
  console.log('minigrafico del crack:', await drag('#crkChart', '#crkTip'));
  await p.locator('#athTable tr.athr').first().tap(); await p.waitForTimeout(600);
  console.log('grafico del dettaglio:', await drag('#athChart', '#athTip'));
  console.log('touch-action:', await p.evaluate(() => [getComputedStyle(document.getElementById('crkChart')).touchAction, getComputedStyle(document.getElementById('athChart')).touchAction].join(' / ')));
  await br.close();
})();
