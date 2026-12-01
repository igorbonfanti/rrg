// QA indipendente 1.14.0, punto 4: dato mancante.
// Casi (data/ath.json servito con route): file di main senza `crack`; `crack` con tutti i campi a null (why null);
// `crack` a null con il motivo; `crack: null`; serie mancante; chg3m e pct mancanti; file 404; file non JSON.
// Per ciascuno: messaggio, nessun numero inventato, nessun errore della pagina, tabella e linea del tempo come prima.
// Uso: BASE=http://127.0.0.1:8841/ MAIN=/tmp/qa-u13/data/ath.json DATA=/tmp/qa-u14/data/ath.json NODE_PATH=$(npm root -g) node u3-mancanti.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8841/';
const MAIN = JSON.parse(fs.readFileSync(process.env.MAIN || '/tmp/qa-u13/data/ath.json', 'utf8'));
const CUR = JSON.parse(fs.readFileSync(process.env.DATA || '/tmp/qa-u14/data/ath.json', 'utf8'));
const OUT = path.join(__dirname, 'shots');
const res = [];
const rec = (ok, id, msg) => { res.push({ ok, id, msg }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: ${msg}`); };
const nul = Object.fromEntries(Object.keys(CUR.crack).map((k) => [k, null]));
const CASES = [
  ['main-senza-crack', JSON.stringify(MAIN), 'missing'],
  ['campi-null', JSON.stringify({ ...CUR, crack: nul }), 'missing'],
  ['campi-null-motivo', JSON.stringify({ ...CUR, crack: { ...nul, why: 'HO=F fermo dal 25/11/2026' } }), 'missing'],
  ['crack-null', JSON.stringify({ ...CUR, crack: null }), 'missing'],
  ['senza-serie', JSON.stringify({ ...CUR, crack: { ...CUR.crack, series: null } }), 'noseries'],
  ['senza-chg3m-pct', JSON.stringify({ ...CUR, crack: { ...CUR.crack, chg3m: null, pct: null } }), 'partial'],
  ['404', null, 'file'],
  ['non-json', '<html>errore</html>', 'file'],
];
const SIZES = [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];

(async () => {
  const br = await chromium.launch();
  for (const [name, body, kind] of CASES) for (const [vw, opt] of SIZES) for (const theme of ['dark', 'light']) {
    const nm = `${name} ${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`;
    const cx = await br.newContext(opt);
    await cx.addInitScript((t) => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', t); }, theme);
    await cx.route('**/data/ath.json*', (r) => (body == null ? r.fulfill({ status: 404, body: 'not found' }) : r.fulfill({ status: 200, contentType: 'application/json', body })));
    const p = await cx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await p.goto(BASE + '#ath'); await p.waitForTimeout(2500);
    const s = await p.evaluate(() => {
      const g = (id) => document.getElementById(id), vis = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
      return { val: g('crkVal').textContent, date: g('crkDate').textContent, facts: g('crkFacts').innerText, miss: vis(g('crkMiss')) ? g('crkMiss').textContent : null, chart: vis(g('crkWrap')), pts: document.querySelectorAll('#crkChart path').length,
        athMiss: vis(g('athMiss')) ? g('athMiss').textContent : null, rows: document.querySelectorAll('#athTable tr.athr').length, pk: g('pkBody') ? g('pkBody').innerText.length : 0, loading: vis(g('athLoading')),
        crkVis: vis(g('crkBox')), note: vis(g('crkNote')), sw: document.documentElement.scrollWidth, vw: innerWidth };
    });
    if (kind === 'missing') {
      rec(s.val === '—' && !s.date && !s.facts && !s.chart && s.miss && /non disponibile/.test(s.miss) && s.rows === 9, nm, `«${s.val}», messaggio «${s.miss}», grafico ${s.chart}, righe ${s.rows}`);
      if (name === 'campi-null-motivo') rec(/HO=F fermo/.test(s.miss || ''), nm, 'motivo del file nel messaggio');
    } else if (kind === 'noseries') {
      rec(s.val !== '—' && !s.chart && /Minigrafico non disponibile/.test(s.miss || ''), nm, `valore «${s.val}», messaggio «${s.miss}», grafico ${s.chart}`);
    } else if (kind === 'partial') {
      rec(s.chart && !/percentile/.test(s.facts) && /3 mesi: —/.test(s.facts) && !s.miss, nm, `dati «${s.facts.replace(/\n/g, ' | ')}», grafico ${s.chart}`);
    } else {
      rec(!!s.athMiss && s.rows === 0, nm, `vista: «${s.athMiss}» (righe ${s.rows}, caricamento visibile ${s.loading})`);
      rec(s.val === '—' && !s.chart && !!s.miss, nm, `crack: «${s.val}», messaggio «${s.miss}», riquadro visibile ${s.crkVis}`);
    }
    rec(s.sw <= s.vw, nm, `nessuno scorrimento orizzontale (${s.sw}/${s.vw})`);
    rec(!errs.length, nm, `nessun errore (${errs.join(' | ')})`);
    if (theme === 'dark' || name === 'main-senza-crack') {
      await p.locator('#crkBox').scrollIntoViewIfNeeded().catch(() => {});
      const bb = await p.locator('#athPanel').boundingBox();
      const cb = await p.locator('#crkBox').boundingBox();
      if (kind === 'file') await p.screenshot({ path: path.join(OUT, `mancante-${name}-${vw}.png`), clip: { x: 0, y: Math.max(0, bb.y - 4), width: +vw, height: Math.min(bb.height + 8, opt.viewport.height) } });
      else if (cb) await p.screenshot({ path: path.join(OUT, `mancante-${name}-${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}.png`), clip: { x: 0, y: Math.max(0, cb.y - 4), width: +vw, height: cb.height + 8 } });
    }
    await cx.close();
  }
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'u3-esito.json'), JSON.stringify(res, null, 1));
  console.log(`\n${res.filter((r) => r.ok).length} ok, ${res.filter((r) => !r.ok).length} falliti`);
})();
