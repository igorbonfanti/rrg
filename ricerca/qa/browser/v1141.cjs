// 1.14.1: STOXX Europe 600 dalla selection list pubblica di STOXX. Controlla, a 1440, 1280, 390 e 360 px, tema chiaro e scuro:
// - la vista 6 Indici si apre (tabella disegnata) e il dettaglio dello STOXX 600 si apre al clic sulla riga SXXP;
// - la nota del riquadro Situazione dice nel title la fonte nuova (selection list pubblica di STOXX) e quando si aggiorna
//   (mesi di revisione senza membri, 8 aggiornamenti l'anno, revisione circa due settimane dopo, cambi straordinari fino a circa due
//   mesi di ritardo), senza le frasi sbagliate della prima versione («una volta al mese», «fino a un mese»), senza più iShares EXSA;
//   un altro indice (NDX) non la cita;
// - riga delle fonti della vista con STOXX tra le fonti dei membri; nessuno scorrimento orizzontale; console senza errori;
// - guida.html#fonti-idx con la fonte nuova e lo stesso avvertimento; versione 1.14.1 in alto.
// Deve fallire sulla 1.14.0 (fonte «holdings iShares EXSA») e sulla prima stesura della 1.14.1 (1b4c940: «una volta al mese»).
// Uso: node ricerca/qa/server/gzserve.mjs . 8798 & BASE=http://127.0.0.1:8798/ NODE_PATH=$(npm root -g) node ricerca/qa/browser/v1141.cjs
// (SHOTS=0 senza immagini, ONLY=1440,390 solo quelle larghezze). Immagini in ricerca/qa/1.14.1/shots/.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8798/';
const SHOTS = process.env.SHOTS !== '0' ? path.join(__dirname, '..', '1.14.1', 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fail = 0, okn = 0;
const ok = (c, m) => { if (!c) { console.log(`FAIL ${m}`); fail++; } else { okn++; if (process.env.VERBOSE) console.log(`OK   ${m}`); } };

const NEW = [/selection list pubblica di STOXX/, /mesi di revisione \(marzo, giugno, settembre, dicembre\)/, /non segna i membri/, /8 volte l'anno/,
  /revisione trimestrale arriva circa due settimane dopo/, /fino a circa due mesi di ritardo/];
// frasi della prima stesura della 1.14.1, sbagliate (rapporto del controllo indipendente, R1): non devono più esserci
const OLD = [/una volta al mese/, /fino a un mese di ritardo/, /segna i 600 membri/];
const SIZES = [['1440', { viewport: { width: 1440, height: 900 } }], ['1280', { viewport: { width: 1280, height: 900 } }],
  ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['360', { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }]];

async function ctx(b, opt, theme) {
  const c = await b.newContext(opt);
  await c.addInitScript((t) => { try { localStorage.setItem('antigravity-theme', t); localStorage.setItem('sm.introSeen', 'true'); } catch {} }, theme);
  return c;
}
const detail = (p) => p.evaluate(() => {
  const q = document.getElementById('ixQuality'), t = document.getElementById('ixTitle');
  return { title: t ? t.textContent : '', qTitle: q ? q.title : '', qText: q ? q.textContent : '', qVis: !!q && q.getClientRects().length > 0,
    facts: (document.getElementById('ixFacts') || {}).textContent || '', sw: document.documentElement.scrollWidth, vw: innerWidth };
});

(async () => {
  const b = await chromium.launch();
  for (const [vw, opt] of SIZES.filter(([v]) => !process.env.ONLY || process.env.ONLY.split(',').includes(v))) for (const theme of ['dark', 'light']) {
    const name = `${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`;
    const c = await ctx(b, opt, theme), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(BASE + '#idx');
    const rows = await p.waitForSelector('#ixTable tbody tr[data-ix="SXXP"]', { timeout: 40000 }).then(() => true).catch(() => false);
    ok(rows, `${name}: vista Indici aperta con la riga SXXP`);
    const ver = await p.evaluate(() => (document.getElementById('verTag') || {}).textContent);
    ok(ver === 'v1.14.1', `${name}: versione «${ver}»`);
    if (rows) {
      await p.click('#ixTable tbody tr[data-ix="SXXP"]');
      await p.waitForTimeout(700);
      const d = await detail(p);
      ok(/^SXXP · STOXX Europe 600/.test(d.title), `${name}: dettaglio dello STOXX 600 («${d.title}»)`);
      ok(d.qVis && /membri di oggi/.test(d.qText), `${name}: nota del riquadro Situazione visibile («${d.qText.slice(0, 60)}…»)`);
      for (const re of NEW) ok(re.test(d.qTitle), `${name}: title della nota con ${re} («${d.qTitle}»)`);
      ok(!/iShares|EXSA/.test(d.qTitle), `${name}: title della nota senza iShares EXSA`);
      for (const re of OLD) ok(!re.test(d.qTitle), `${name}: title della nota senza ${re}`);
      ok(/Copertura\d+ su \d+ membri con prezzi/.test(d.facts), `${name}: copertura mostrata («${(d.facts.match(/Copertura[^A-Z]*/) || [''])[0]}»)`);
      const src = await p.evaluate(() => (document.getElementById('ixSrc') || {}).textContent || '');
      ok(/membri da Wikipedia, iShares, STOXX, Nasdaq/.test(src), `${name}: riga delle fonti con STOXX («${src.slice(0, 90)}»)`);
      ok(d.sw <= d.vw, `${name}: nessuno scorrimento orizzontale (${d.sw} > ${d.vw})`);
      if (SHOTS) {
        await p.evaluate(() => document.getElementById('ixQuality').scrollIntoView({ block: 'center' }));
        await p.waitForTimeout(300);
        await p.screenshot({ path: path.join(SHOTS, `${name}-situazione.png`) });
      }
      // un altro indice non cita la selection list di STOXX
      await p.evaluate(() => { const r = document.querySelector('#ixTable tbody tr[data-ix="NDX"]'); if (r) r.click(); });
      await p.waitForTimeout(500);
      const n = await detail(p);
      ok(/^NDX/.test(n.title) && !/STOXX/.test(n.qTitle) && /Fonte/.test(n.qTitle), `${name}: NDX con la sua fonte («${n.qTitle.slice(0, 80)}»)`);
    }
    ok(!errs.length, `${name}: console senza errori (${errs.slice(0, 3).join(' | ')})`);
    await c.close();
  }
  // guida
  const c = await ctx(b, { viewport: { width: 1280, height: 900 } }, 'light'), p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(BASE + 'guida.html#fonti-idx');
  await p.waitForTimeout(500);
  const g = await p.evaluate(() => { const h = document.getElementById('fonti-idx'); const ul = h && h.nextElementSibling; return ul ? ul.textContent : ''; });
  for (const re of [/STOXX Europe 600/, ...NEW]) ok(re.test(g), `guida #fonti-idx: ${re}`);
  for (const re of OLD) ok(!re.test(g), `guida #fonti-idx senza ${re}`);
  ok(!errs.length, `guida: console senza errori (${errs.slice(0, 3).join(' | ')})`);
  await c.close();
  await b.close();
  console.log(`${okn} controlli passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
