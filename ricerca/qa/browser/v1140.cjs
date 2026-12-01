// 1.14.0: crack spread 3-2-1 dei future nella vista 0, sotto la tabella della distanza dal massimo (solo riferimento).
// Controlla, a 1440, 1280, 390 e 360 px, tema chiaro e scuro:
// - riquadro presente sotto la tabella, con il titolo «solo riferimento»; valore, data, percentile con la data d'inizio,
//   distanza dal massimo dei 12 mesi (con valore e data) e variazione a 3 mesi uguali a data/ath.json (`crack`);
// - minigrafico SVG con un punto per seduta della serie del file, il cerchio sul massimo dei 12 mesi e le date agli estremi;
//   al passaggio del mouse (o al tocco) data e valore della seduta indicata, uguali al file;
// - nessun colore di allarme (la linea non usa i colori di rialzo/ribasso né l'ambra);
// - bottone «i» che si apre con il testo (future, spot EIA, backtest, raffinerie) e il link a guida.html#crack-spread (dentro #credito-petrolio);
// - riga «Fonti e note» con RB=F e HO=F; nessuno scorrimento orizzontale; console senza errori;
// - file mancante (404): riquadro nascosto, messaggio della vista; crack non disponibile (campi a null con il motivo): «—» e messaggio, nessun numero;
// - guida: paragrafo in #credito-petrolio con i numeri della ricerca e la sezione #fonti-ath con i future; versione 1.14.0.
// Deve fallire sulla 1.13.1 (nessun riquadro del crack).
// Uso: BASE=http://127.0.0.1:8797/ NODE_PATH=$(npm root -g) node ricerca/qa/browser/v1140.cjs   (SHOTS=0 senza immagini,
// ONLY=1440,390 solo quelle larghezze). Immagini in ricerca/qa/1.14.0/shots/.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8797/';
const SHOTS = process.env.SHOTS !== '0' ? path.join(__dirname, '..', '1.14.0', 'shots') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fail = 0, okn = 0;
const ok = (c, m) => { if (!c) { console.log(`FAIL ${m}`); fail++; } else { okn++; if (process.env.VERBOSE) console.log(`OK   ${m}`); } };

// numeri all'italiana come js/format.js
const fmt = (v, d) => (v < 0 && Math.abs(v).toFixed(d) !== (0).toFixed(d) ? '−' : '') + Math.abs(v).toFixed(d).replace('.', ',');
const sgn = (v, d) => (Math.abs(v).toFixed(d) === (0).toFixed(d) ? '' : v > 0 ? '+' : '−') + fmt(Math.abs(v), d);
const dIT = (s) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const ATH = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', '..', 'data', 'ath.json'), 'utf8'));
const C = ATH.crack;
let SD = null, SV = null;
if (C && C.series) {
  SD = [C.series.d0]; for (const ch of C.series.gaps) SD.push(new Date(Date.parse(SD.at(-1)) + parseInt(ch, 36) * 864e5).toISOString().slice(0, 10));
  let a = 0; SV = C.series.cd.map((x, i) => (a = i ? a + x : x) / C.series.ps);
}

const SIZES = [['1440', { viewport: { width: 1440, height: 900 } }], ['1280', { viewport: { width: 1280, height: 900 } }],
  ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['360', { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true }]];

async function ctx(b, opt, theme) {
  const c = await b.newContext(opt);
  await c.addInitScript((t) => { try { localStorage.setItem('antigravity-theme', t); localStorage.setItem('sm.introSeen', 'true'); } catch {} }, theme);
  return c;
}
const state = (p) => p.evaluate(() => {
  const g = (id) => document.getElementById(id), vis = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
  const tx = (id) => (g(id) ? g(id).textContent : '');
  return { val: tx('crkVal'), date: tx('crkDate'), facts: tx('crkFacts'),
    miss: vis(g('crkMiss')) ? g('crkMiss').textContent : null, chart: vis(g('crkWrap')), sw: document.documentElement.scrollWidth, vw: innerWidth };
});

(async () => {
  ok(C && !C.why && C.asOf, `data/ath.json con il crack (asOf ${C && C.asOf}${C && C.why ? `, ${C.why}` : ''})`);
  const b = await chromium.launch();
  for (const [vw, opt] of SIZES.filter(([v]) => !process.env.ONLY || process.env.ONLY.split(',').includes(v))) for (const theme of ['dark', 'light']) {
    const name = `${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`, phone = !!opt.hasTouch;
    const c = await ctx(b, opt, theme), p = await c.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(BASE + '#ath'); await p.waitForSelector('#athTable tr.athr', { timeout: 40000 }).catch(() => ok(false, `${name}: tabella della vista 0 non disegnata`));
    await p.waitForTimeout(800);
    // posizione: sotto la tabella, nello stesso pannello, titolo con «solo riferimento»
    const pos = await p.evaluate(() => {
      const box = document.getElementById('crkBox'), t = document.getElementById('athTable');
      if (!box || !t) return null;
      const h = box.querySelector('.ph h3');
      return { below: box.getBoundingClientRect().top >= t.getBoundingClientRect().bottom - 1, inPanel: !!box.closest('#athPanel'), title: h ? h.textContent : '', vis: box.getClientRects().length > 0 };
    });
    ok(pos && pos.vis && pos.below && pos.inPanel, `${name}: riquadro del crack visibile sotto la tabella (${JSON.stringify(pos)})`);
    ok(pos && /crack spread 3-2-1/i.test(pos.title) && /solo riferimento/i.test(pos.title) && /future/i.test(pos.title), `${name}: titolo «${pos && pos.title}»`);
    const s = await state(p);
    if (C && C.asOf) {
      ok(s.val === `${fmt(C.last, 2)} $/barile`, `${name}: valore «${s.val}» (file ${C.last})`);
      ok(s.date === `al ${dIT(C.asOf)}`, `${name}: data «${s.date}»`);
      ok(s.facts.includes(`${fmt(C.pct, 1)}° percentile della storia dal ${dIT(C.from)}`), `${name}: percentile e inizio della storia («${s.facts}»)`);
      ok(s.facts.includes(`${C.distPct === 0 ? '0,0%' : sgn(C.distPct, 1) + '%'} dal massimo dei 12 mesi (${fmt(C.max12, 2)} $ il ${dIT(C.max12Date)})`), `${name}: distanza dal massimo dei 12 mesi`);
      if (C.chg3m) ok(s.facts.includes(`3 mesi: ${sgn(C.chg3m.chg, 2)} $${C.chg3m.pct != null ? ` (${sgn(C.chg3m.pct, 1)}%)` : ''} dal ${dIT(C.chg3m.from)}`), `${name}: variazione a 3 mesi`);
      ok(!s.miss, `${name}: nessun messaggio di dato mancante (${s.miss})`);
    }
    ok(s.sw <= s.vw, `${name}: nessuno scorrimento orizzontale (${s.sw} > ${s.vw})`);
    // minigrafico
    const g = await p.evaluate(() => {
      const svg = document.getElementById('crkChart'); if (!svg) return null;
      const l = svg.querySelector('path.crk-l'), cs = getComputedStyle(l || svg);
      const r = svg.getBoundingClientRect(), wr = document.getElementById('crkBox').getBoundingClientRect();
      return { pts: l ? (l.getAttribute('d').match(/[ML]/g) || []).length : 0, max: !!svg.querySelector('circle.crk-m'), last: !!svg.querySelector('circle.crk-n'),
        texts: [...svg.querySelectorAll('text')].map((t) => t.textContent), stroke: cs.stroke, w: r.width, h: r.height, inBox: r.right <= wr.right + 1 && r.left >= wr.left - 1,
        up: getComputedStyle(document.documentElement).getPropertyValue('--up').trim(), down: getComputedStyle(document.documentElement).getPropertyValue('--down').trim(), amber: getComputedStyle(document.documentElement).getPropertyValue('--amber').trim() };
    });
    ok(g && SV && g.pts === SV.length, `${name}: minigrafico con un punto per seduta (${g && g.pts} contro ${SV && SV.length})`);
    ok(g && g.max && g.last, `${name}: cerchio sul massimo dei 12 mesi e punto sull'ultima seduta`);
    ok(g && SD && g.texts.includes(dIT(SD[0])) && g.texts.includes(dIT(SD.at(-1))), `${name}: date agli estremi (${g && g.texts.join(' | ')})`);
    ok(g && g.w > 150 && g.h > 40 && g.inBox, `${name}: dimensioni del minigrafico (${g && Math.round(g.w)}×${g && Math.round(g.h)}, dentro il riquadro ${g && g.inBox})`);
    const hex = (x) => { const m = x.match(/\d+/g); return m ? '#' + m.slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('') : x; };
    ok(g && ![g.up, g.down, g.amber].map((x) => x.toLowerCase()).includes(hex(g.stroke).toLowerCase()), `${name}: linea senza colori di allarme (${g && hex(g.stroke)})`);
    // passaggio del mouse o tocco: data e valore uguali al file
    if (await p.$('#crkChart')) { await (await p.$('#crkChart')).scrollIntoViewIfNeeded(); await p.waitForTimeout(100); }
    const svgBox = (await p.$('#crkChart')) ? await (await p.$('#crkChart')).boundingBox() : null;
    if (!svgBox) ok(false, `${name}: minigrafico assente, nessun riquadro al passaggio del mouse`);
    else for (const f of [0.02, 0.5, 0.98]) {
      const X = svgBox.x + svgBox.width * f * 0.88, Y = svgBox.y + svgBox.height / 2; // il riquadro dei dati è largo W − 52 px
      if (phone) await p.touchscreen.tap(X, Y); else await p.mouse.move(X, Y);
      await p.waitForTimeout(120);
      const tip = await p.evaluate(() => { const t = document.getElementById('crkTip'); return t && !t.hidden ? t.textContent : null; });
      const m = tip && tip.match(/(\d\d)\/(\d\d)\/(\d{4}).*Future\s*(−?[\d,]+) \$\/barile/);
      const k = m && SD ? SD.indexOf(`${m[3]}-${m[2]}-${m[1]}`) : -1;
      ok(m && k >= 0 && m[4] === fmt(SV[k], 2), `${name}: riquadro al ${Math.round(f * 100)}% «${tip}»${k >= 0 ? ` (file ${SV[k]})` : ''}`);
    }
    if (phone) await p.touchscreen.tap(4, 4); else await p.mouse.move(2, 2);
    await p.waitForTimeout(150);
    // bottone «i»
    const ib = p.locator('#crkBox button.info');
    if (await ib.count()) {
      await (phone ? ib.tap() : ib.click()); await p.waitForTimeout(250);
      const pop = await p.evaluate(() => { const x = document.getElementById('infopop'); if (!x || x.hidden) return null; const r = x.getBoundingClientRect(); return { t: x.textContent, l: r.left, r: r.right, vw: innerWidth, link: (x.querySelector('.infopop-g a') || {}).href || '' }; });
      ok(pop && /future/i.test(pop.t) && /EIA/.test(pop.t) && /backtest/.test(pop.t) && /raffiner/.test(pop.t) && /petrolio/.test(pop.t), `${name}: testo del riquadro «i» (${pop && pop.t.slice(0, 90)}…)`);
      ok(pop && pop.link.endsWith('guida.html#crack-spread'), `${name}: link della «i» al paragrafo della guida (${pop && pop.link})`);
      ok(pop && pop.l >= 0 && pop.r <= pop.vw, `${name}: riquadro «i» dentro lo schermo`);
      if (phone) await p.touchscreen.tap(4, 4); else await p.mouse.click(4, 4);
      await p.waitForTimeout(150);
    } else ok(false, `${name}: bottone «i» del crack assente`);
    const src = await p.evaluate(() => (document.getElementById('athSrc') || {}).textContent || '');
    ok(/RB=F/.test(src) && /HO=F/.test(src), `${name}: riga «Fonti e note» con RB=F e HO=F`);
    if (SHOTS && (vw === '1440' || vw === '390')) {
      const box = await p.$('#crkBox'); await box.scrollIntoViewIfNeeded(); const r = await box.boundingBox();
      if (!phone) { const sb = await (await p.$('#crkChart')).boundingBox(); await p.mouse.move(sb.x + sb.width * 0.55, sb.y + sb.height / 2); await p.waitForTimeout(150); }
      await p.screenshot({ path: path.join(SHOTS, `crack-${name}.png`), clip: { x: 0, y: Math.max(0, r.y - 220), width: +vw, height: Math.min(r.height + 260, phone ? 844 : 900) } });
      await p.mouse.move(2, 2).catch(() => {});
      await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(SHOTS, `vista0-${name}.png`), fullPage: true });
    }
    ok(!errs.length, `${name}: console senza errori (${errs.join(' | ')})`);
    await c.close();
  }
  // file mancante e crack non disponibile (campi a null con il motivo): «—» e messaggio, nessun numero
  for (const [what, body] of [['404', null], ['why', { ...ATH, crack: { ...Object.fromEntries(Object.keys(C || {}).map((k) => [k, null])), method: 'x', symbols: ['RB=F', 'HO=F', 'CL=F'], why: 'HO=F non arrivato da Yahoo' } }], ['assente', (() => { const { crack, ...rest } = ATH; return rest; })()]]) {
    for (const [vw, opt] of [SIZES[0], SIZES[2]]) {
      const c = await ctx(b, opt, 'dark'), p = await c.newPage(), errs = [];
      p.on('pageerror', (e) => errs.push(e.message));
      await c.route('**/data/ath.json*', (r) => (body ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) }) : r.fulfill({ status: 404, body: 'no' })));
      await p.goto(BASE + '#ath'); await p.waitForTimeout(2500);
      const s = await state(p);
      // file mancante: il riquadro sparisce (lo dice il messaggio della vista, controllo d'uso della 1.14.0); altrimenti «—» e messaggio
      if (what === '404') ok(await p.evaluate(() => document.getElementById('crkBox').hidden && !document.getElementById('athMiss').hidden), `${what} ${vw}: riquadro del crack nascosto, messaggio della vista`);
      else ok(s.val === '—' && !s.chart && s.miss && /non disponibile/.test(s.miss) && !/\d+,\d\d/.test(s.facts || ''), `${what} ${vw}: «—» e messaggio («${s.miss}», valore «${s.val}», dati «${s.facts}»)`);
      if (what === 'why') ok(/HO=F non arrivato/.test(s.miss || ''), `${what} ${vw}: motivo nel messaggio`);
      ok(s.sw <= s.vw, `${what} ${vw}: nessuno scorrimento orizzontale`);
      ok(!errs.length, `${what} ${vw}: nessun errore della pagina (${errs.join(' | ')})`);
      await c.close();
    }
  }
  // guida e versione
  {
    const c = await ctx(b, SIZES[0][1], 'dark'), p = await c.newPage();
    await p.goto(BASE + 'guida.html#credito-petrolio'); await p.waitForTimeout(500);
    const t = await p.evaluate(() => { const h = document.getElementById('credito-petrolio'); let s = '', e = h && h.nextElementSibling; while (e && e.tagName !== 'H3' && e.tagName !== 'H2') { s += e.textContent + ' '; e = e.nextElementSibling; } return { s, crack: !!document.getElementById('crack-spread'), fonti: (document.getElementById('fonti-ath') || {}).nextElementSibling ? document.getElementById('fonti-ath').nextElementSibling.textContent : '' }; });
    ok(t.crack && /Crack spread 3-2-1/.test(t.s), 'guida: paragrafo del crack spread in #credito-petrolio');
    for (const n of ['7 casi su 18', '18 casi su 33 (54,5%)', '49,4%', '7 su 16, 43,8%', '6 su 11, 54,5%', '0,13 di R²', '0,97 $', '0,967', '23,86 $', 'ricerca/crack-spread/']) ok(t.s.includes(n), `guida: «${n}» in #credito-petrolio`);
    ok(/RB=F/.test(t.fonti) && /HO=F/.test(t.fonti) && /ricerca\/crack-spread\//.test(t.fonti), 'guida: #fonti-ath con i future del crack');
    await p.goto(BASE + 'version.json'); const v = JSON.parse(await p.evaluate(() => document.body.innerText));
    ok(/^1\.14\.\d+$/.test(v.version), `version.json ${v.version} (1.14.x)`);
    const jsv = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'js', 'version.js'), 'utf8');
    ok(jsv.includes(`'${v.version}'`) || jsv.includes(`"${v.version}"`), `js/version.js uguale a version.json (${v.version})`);
    await c.close();
  }
  await b.close();
  console.log(`\n${okn} ok, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
