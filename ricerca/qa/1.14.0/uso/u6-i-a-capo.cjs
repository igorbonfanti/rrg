// QA indipendente 1.14.0: il «i» sta sulla stessa riga del suo titolo (criterio di ricerca/qa/1.13.0/uso/pagina.cjs)?
// Vista 0, 1.14.0 (BASE14) e 1.13.1 (BASE13), larghezze 1440, 1024, 768, 390, 360.
// Uso: NODE_PATH=$(npm root -g) node u6-i-a-capo.cjs
const { chromium } = require('playwright');
const path = require('path');
const B = { '1.14.0': process.env.BASE14 || 'http://127.0.0.1:8841/', '1.13.1': process.env.BASE13 || 'http://127.0.0.1:8842/' };
(async () => {
  const br = await chromium.launch();
  for (const [ver, base] of Object.entries(B)) for (const w of [1440, 1024, 768, 390, 360]) {
    const touch = w < 800;
    const cx = await br.newContext({ viewport: { width: w, height: 900 }, isMobile: touch, hasTouch: touch, deviceScaleFactor: touch ? 2 : 1 });
    await cx.addInitScript(() => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', 'dark'); });
    const p = await cx.newPage(); await p.goto(base + '#ath'); await p.waitForSelector('#athTable tr.athr'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => [...document.querySelectorAll('#v-ath button.info')].filter((b) => b.getClientRects().length).map((b) => {
      const h = b.previousElementSibling; const a = b.getBoundingClientRect(); const pr = h ? h.getBoundingClientRect() : null;
      return `${b.getAttribute('aria-label').replace('Spiegazione: ', '')}: ${pr && /^H[23]$/.test(h.tagName) ? (a.top > pr.bottom - 2 ? 'A CAPO DA SOLO' : 'stessa riga') : 'n/d'}`;
    }));
    console.log(`${ver} ${w}: ${r.join(' · ')}`);
    if (ver === '1.14.0' && w === 390) { await p.locator('#crkBox').scrollIntoViewIfNeeded(); const bb = await p.locator('#crkBox .ph').boundingBox(); await p.screenshot({ path: path.join(__dirname, 'shots', 'i-a-capo-390.png'), clip: { x: 0, y: bb.y - 4, width: 390, height: bb.height + 8 } }); }
    await cx.close();
  }
  await br.close();
})();
