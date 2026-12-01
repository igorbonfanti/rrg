// Controllo QA 1.14.1 (indipendente da v1141.cjs): vista Indici con lo STOXX Europe 600 a 1440 e 390 px, tema chiaro e
// scuro. Registra errori della pagina e della console, richieste fallite, testo della nota della fonte (title), riga delle
// fonti, copertura, scorrimento orizzontale; legge guida.html#fonti-idx. Immagini in ./shots (escluse da git).
// Uso: BASE=http://127.0.0.1:8851/ NODE_PATH=$(npm root -g) node browser_indici.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8851/';
const SH = path.join(__dirname, 'shots');
fs.mkdirSync(SH, { recursive: true });
const out = [];
(async () => {
  const b = await chromium.launch();
  for (const [w, h, mob] of [[1440, 900, false], [390, 844, true]]) for (const theme of ['light', 'dark']) {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: mob, hasTouch: mob });
    await c.addInitScript((t) => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', t); }, theme);
    const p = await c.newPage();
    const errs = [], badReq = [];
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text()); });
    p.on('requestfailed', (r) => badReq.push(r.url()));
    p.on('response', (r) => { if (r.status() >= 400) badReq.push(r.status() + ' ' + r.url()); });
    await p.goto(BASE + '#idx', { waitUntil: 'networkidle' });
    await p.waitForSelector('#ixTable tbody tr[data-ix="SXXP"]', { timeout: 40000 });
    await p.click('#ixTable tbody tr[data-ix="SXXP"]');
    await p.waitForTimeout(800);
    const r = await p.evaluate(() => {
      const q = document.getElementById('ixQuality');
      return { ver: (document.getElementById('verTag') || {}).textContent, title: (document.getElementById('ixTitle') || {}).textContent,
        qText: q && q.textContent, qTitle: q && q.title, src: (document.getElementById('ixSrc') || {}).textContent,
        facts: (document.getElementById('ixFacts') || {}).textContent, sw: document.documentElement.scrollWidth, vw: innerWidth,
        canvas: [...document.querySelectorAll('#view-idx canvas, canvas')].filter((x) => x.getClientRects().length && x.width > 0).length };
    });
    await p.evaluate(() => document.getElementById('ixQuality').scrollIntoView({ block: 'center' }));
    await p.screenshot({ path: path.join(SH, `${w}-${theme}.png`) });
    out.push({ w, theme, ...r, errs, badReq });
    await c.close();
  }
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await c.newPage();
  await p.goto(BASE + 'guida.html#fonti-idx', { waitUntil: 'networkidle' });
  const g = await p.evaluate(() => { const e = document.getElementById('fonti-idx'); return e ? e.innerText : null; });
  out.push({ guida: g });
  await b.close();
  console.log(JSON.stringify(out, null, 1));
})();
