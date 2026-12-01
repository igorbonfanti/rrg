// QA 1.14.0: main con i file dell'app della 1.14.0 copiati e i dati di main (data/ath.json senza `crack`), come al primo
// giro dopo la pubblicazione. Il riquadro deve dire che il dato manca, senza errori, su computer e telefono, chiaro e scuro.
// Uso: BASE=http://127.0.0.1:8812/ NODE_PATH=$(npm root -g) node main-primo-giro.cjs
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fail = 0;
  for (const [vw, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) for (const theme of ['dark', 'light']) {
    const c = await b.newContext(opt);
    await c.addInitScript((t) => { try { localStorage.setItem('antigravity-theme', t); localStorage.setItem('sm.introSeen', 'true'); } catch {} }, theme);
    const p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(process.env.BASE + '#ath'); await p.waitForSelector('#athTable tr.athr', { timeout: 30000 }).catch(() => {}); await p.waitForTimeout(600);
    const s = await p.evaluate(() => ({ rows: document.querySelectorAll('#athTable tr.athr').length, val: document.getElementById('crkVal').textContent,
      miss: document.getElementById('crkMiss').hidden ? null : document.getElementById('crkMiss').textContent, chart: !document.getElementById('crkWrap').hidden,
      ver: document.getElementById('verTag').textContent, sw: document.documentElement.scrollWidth, vw: innerWidth }));
    const good = !errs.length && s.rows === 9 && s.val === '—' && /non disponibile \(dato non presente in data\/ath.json\)/.test(s.miss || '') && !s.chart && s.sw <= s.vw && /1\.14\.0/.test(s.ver);
    if (!good) fail++;
    console.log(`${good ? 'OK  ' : 'FAIL'} ${vw} ${theme}: ${JSON.stringify(s)} errori: ${errs.join(' | ')}`);
    await c.close();
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
