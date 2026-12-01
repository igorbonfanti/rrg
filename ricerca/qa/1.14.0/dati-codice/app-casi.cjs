// QA 1.14.0 (controllo indipendente): riquadro del crack spread nella vista 0 con diversi data/ath.json serviti al posto
// di quello del sito (route di Playwright). Per ogni caso: nessun errore in console o della pagina, tabella dei mercati
// disegnata, numeri uguali al ricalcolo indipendente (ricalcolo.json) o «—»/messaggio dove il dato manca.
// Uso: BASE=http://127.0.0.1:8811/ ATH=<ath.json della corsa> MAIN=<ath.json di main> RIC=<ricalcolo.json>
//      NODE_PATH=$(npm root -g) node app-casi.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE;
const RUN = JSON.parse(fs.readFileSync(process.env.ATH, 'utf8'));
const MAIN = JSON.parse(fs.readFileSync(process.env.MAIN, 'utf8'));
const RIC = JSON.parse(fs.readFileSync(process.env.RIC, 'utf8')).ricalcolo;
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
const res = []; let fail = 0;
const ok = (c, m) => { res.push(`${c ? 'OK  ' : 'FAIL'} ${m}`); if (!c) fail++; };
// formato italiano scritto qui da capo (non quello dell'app): virgola decimale, segno meno tipografico
const it = (v, d) => { const s = Math.abs(v).toFixed(d).replace('.', ','); return (v < 0 && Number(s.replace(',', '.')) !== 0 ? '−' : '') + s; };
const sg = (v, d) => (Number(Math.abs(v).toFixed(d)) === 0 ? '' : v > 0 ? '+' : '−') + Math.abs(v).toFixed(d).replace('.', ',');
const di = (s) => s.split('-').reverse().join('/');
const clone = (o) => JSON.parse(JSON.stringify(o));
const C = RUN.crack;
const cases = [
  ['corsa vera', RUN, 'full'],
  ['main (crack assente)', MAIN, 'missing'],
  ['emptyCrack (future non arrivato)', { ...clone(RUN), crack: { ...Object.fromEntries(Object.keys(C).map((k) => [k, null])), method: C.method, symbols: C.symbols, why: 'RB=F non arrivato da Yahoo' } }, 'missing'],
  ['crack: null', { ...clone(RUN), crack: null }, 'missing'],
  ['crack: stringa', { ...clone(RUN), crack: 'boh' }, 'missing'],
  ['last come stringa', { ...clone(RUN), crack: { ...clone(C), last: '36.8' } }, 'missing'],
  ['campi null (pct, max12, distPct, chg3m, series)', { ...clone(RUN), crack: { ...clone(C), pct: null, max12: null, max12Date: null, distPct: null, chg3m: null, series: null } }, 'partial'],
  ['distPct null, chg3m.pct null', { ...clone(RUN), crack: { ...clone(C), distPct: null, chg3m: { ...C.chg3m, pct: null } } }, 'partial2'],
  ['serie di una seduta', { ...clone(RUN), crack: { ...clone(C), series: { d0: C.asOf, gaps: '', cd: [Math.round(C.last * 100)], ps: 100 } } }, 'short1'],
  ['serie di due sedute', { ...clone(RUN), crack: { ...clone(C), series: { d0: '2026-11-27', gaps: '3', cd: [3700, -20], ps: 100 } } }, 'short2'],
  ['serie con lunghezze diverse', { ...clone(RUN), crack: { ...clone(C), series: { ...C.series, cd: C.series.cd.slice(0, 10) } } }, 'short1'],
  ['serie piatta (tutti uguali)', { ...clone(RUN), crack: { ...clone(C), series: { d0: '2026-11-20', gaps: '3111', cd: [3680, 0, 0, 0, 0], ps: 100 } } }, 'short2'],
  ['ath.json 404', null, 'missing'],
];
(async () => {
  const b = await chromium.launch();
  const sizes = [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];
  for (const [name, file, kind] of cases) for (const [vw, opt] of sizes) for (const theme of (kind === 'full' || name.startsWith('main') ? ['dark', 'light'] : ['dark'])) {
    const tag = `${name} · ${vw} · ${theme}`;
    const c = await b.newContext(opt);
    await c.addInitScript((t) => { try { localStorage.setItem('antigravity-theme', t); localStorage.setItem('sm.introSeen', 'true'); } catch {} }, theme);
    await c.route('**/data/ath.json*', (r) => (file ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(file) }) : r.fulfill({ status: 404, body: 'not found' })));
    const p = await c.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push('pageerror: ' + e.message)); p.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource/.test(m.text()) && errs.push(m.text()));
    await p.goto(BASE + '#ath');
    await p.waitForFunction(() => { const v = document.getElementById('crkVal'), m = document.getElementById('crkMiss'), t = document.getElementById('athTable'); return t && (t.querySelector('tr') || !document.getElementById('athMiss').hidden) && v; }, null, { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(700);
    const s = await p.evaluate(() => {
      const g = (id) => document.getElementById(id), vis = (e) => !!e && !e.hidden && e.getClientRects().length > 0;
      return { val: g('crkVal').textContent, date: g('crkDate').textContent, facts: g('crkFacts').textContent, miss: vis(g('crkMiss')) ? g('crkMiss').textContent : null,
        chart: vis(g('crkWrap')), pts: g('crkChart').querySelector('path.crk-l') ? (g('crkChart').querySelector('path.crk-l').getAttribute('d').match(/[ML]/g) || []).length : 0,
        nan: /NaN|undefined|Infinity/.test(g('crkBox').textContent + g('crkChart').innerHTML), rows: g('athTable').querySelectorAll('tr.athr').length,
        sw: document.documentElement.scrollWidth, vw: innerWidth, ver: (g('verTag') || {}).textContent || '' };
    });
    ok(errs.length === 0, `${tag}: nessun errore (${errs.join(' | ')})`);
    ok(!s.nan, `${tag}: nessun NaN/undefined/Infinity nel riquadro`);
    ok(s.sw <= s.vw, `${tag}: nessuno scorrimento orizzontale (${s.sw}/${s.vw})`);
    if (file) ok(s.rows === file.markets.length, `${tag}: tabella dei mercati disegnata (${s.rows} righe)`);
    if (kind === 'full') {
      ok(s.val === `${it(RIC.last, 2)} $/barile`, `${tag}: valore «${s.val}» = ricalcolo ${RIC.last}`);
      ok(s.date === `al ${di(RIC.asOf)}`, `${tag}: data «${s.date}»`);
      ok(s.facts.includes(`${it(RIC.pct, 1)}° percentile della storia dal ${di(RIC.from)}`), `${tag}: percentile ${RIC.pct} dal ${RIC.from}`);
      ok(s.facts.includes(`${sg(RIC.distPct, 1)}% dal massimo dei 12 mesi (${it(RIC.max12, 2)} $ il ${di(RIC.max12Date)})`), `${tag}: distanza ${RIC.distPct} da ${RIC.max12} il ${RIC.max12Date}`);
      ok(s.facts.includes(`3 mesi: ${sg(RIC.chg3m.chg, 2)} $ (${sg(RIC.chg3m.pct, 1)}%) dal ${di(RIC.chg3m.from)}`), `${tag}: 3 mesi ${RIC.chg3m.chg} (${RIC.chg3m.pct}%) dal ${RIC.chg3m.from}`);
      ok(s.chart && s.pts === 251 && !s.miss, `${tag}: minigrafico con ${s.pts} punti (attesi 251), nessun messaggio`);
      // passaggio del mouse / tocco su 5 punti: data e valore uguali alla serie ricalcolata
      const ric = JSON.parse(fs.readFileSync(process.env.RIC, 'utf8'));
      await p.locator('#crkChart').scrollIntoViewIfNeeded(); await p.waitForTimeout(200); const box = await p.locator('#crkChart').boundingBox();
      for (const fr of [0.02, 0.25, 0.5, 0.75, 0.99]) {
        const x = box.x + 2 + fr * (box.width - 52), y = box.y + box.height / 2;
        if (opt.hasTouch) await p.touchscreen.tap(x, y); else await p.mouse.move(x, y);
        await p.waitForTimeout(150);
        const tip = await p.evaluate(() => { const t = document.getElementById('crkTip'); return t.hidden ? null : t.textContent; });
        const m = tip && tip.match(/(\d\d\/\d\d\/\d{4}).*?Future([−\d,.]+) \$\/barile/);
        ok(!!m, `${tag}: riquadro al passaggio a ${fr} («${tip}»)`);
        if (m) {
          const iso = m[1].split('/').reverse().join('-');
          const v = ric.serie_valori ? ric.serie_valori[iso] : undefined;
          ok(v !== undefined && it(v, 2) === m[2], `${tag}: ${iso} ${m[2]} = ricalcolo ${v}`);
        }
      }
      // bottone «i»
      await p.click('#crkBox button.info'); await p.waitForTimeout(250);
      const info = await p.evaluate(() => { const o = [...document.querySelectorAll('#infopop')].find((e) => e.getClientRects().length && /crack/i.test(e.textContent)); return o ? o.textContent : null; });
      ok(info && /0,97/.test(info) && /23,86/.test(info) && /07\/11\/2022/.test(info), `${tag}: «i» aperto con i numeri (${info ? info.slice(0, 60) + '…' : 'non trovato'})`);
      await p.keyboard.press('Escape');
      await p.locator('#crkBox').screenshot({ path: path.join(SHOTS, `crack-${vw}-${theme}.png`) });
    } else if (kind === 'missing') {
      ok(s.val === '—' && !s.chart && s.facts === '' && s.miss && /non disponibile/.test(s.miss), `${tag}: «—» e messaggio («${s.miss}»)`);
      if (name.startsWith('main') && vw === '390') await p.locator('#crkBox').screenshot({ path: path.join(SHOTS, `crack-main-${vw}-${theme}.png`) });
      if (name.startsWith('emptyCrack')) ok(s.miss && s.miss.includes('RB=F non arrivato da Yahoo'), `${tag}: motivo nel messaggio`);
    } else if (kind === 'partial') {
      ok(s.val.startsWith('36,80') && /3 mesi: —/.test(s.facts) && !/percentile/.test(s.facts) && !s.chart && /Minigrafico non disponibile/.test(s.miss || ''), `${tag}: valore, «3 mesi: —», niente percentile, messaggio del minigrafico («${s.facts}» / «${s.miss}»)`);
    } else if (kind === 'partial2') {
      ok(/— dal massimo dei 12 mesi/.test(s.facts) && /3 mesi: −36,61 \$ dal/.test(s.facts) && s.chart, `${tag}: «—» per la distanza, 3 mesi senza % («${s.facts}»)`);
    } else if (kind === 'short1') {
      ok(!s.chart && /Minigrafico non disponibile/.test(s.miss || '') && s.val.startsWith('36,80'), `${tag}: valore e messaggio del minigrafico («${s.miss}»)`);
    } else if (kind === 'short2') {
      ok(s.chart && s.pts >= 2 && !s.miss, `${tag}: minigrafico con ${s.pts} punti`);
    }
    await c.close();
  }
  await b.close();
  fs.writeFileSync(path.join(__dirname, 'app-casi.txt'), res.join('\n') + `\n\n${res.length - fail} ok, ${fail} falliti\n`);
  console.log(res.filter((x) => x.startsWith('FAIL')).join('\n') || 'tutti ok'); console.log(`${res.length - fail} ok, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
