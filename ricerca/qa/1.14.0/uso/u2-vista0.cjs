// QA indipendente 1.14.0, punto 3: il riquadro del crack non disturba il resto della vista 0.
// Stessi dati per le due versioni (data/ath.json e data/ath_history.json del worktree della 1.14.0, serviti con route),
// 1.14.0 (BASE14) contro 1.13.1 (BASE13): tabella, ordinamento, clic su una riga (dettaglio, grafico, profilo dei volumi,
// riquadro al passaggio del mouse), zoom ed Esc, linea del tempo dei massimi, console. Più: ridimensionamento della
// finestra e rotazione (il minigrafico si ridisegna alla nuova larghezza), riquadro del crack aperto e clic su una riga.
// Uso: BASE14=http://127.0.0.1:8841/ BASE13=http://127.0.0.1:8842/ NODE_PATH=$(npm root -g) node u2-vista0.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const B14 = process.env.BASE14 || 'http://127.0.0.1:8841/', B13 = process.env.BASE13 || 'http://127.0.0.1:8842/';
const DATA = process.env.DATADIR || '/tmp/qa-u14/data';
const OUT = path.join(__dirname, 'shots');
const res = [];
const rec = (ok, id, msg) => { res.push({ ok, id, msg }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: ${msg}`); };
const SIZES = [['1440', { viewport: { width: 1440, height: 900 } }], ['1024', { viewport: { width: 1024, height: 768 } }],
  ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]];

async function open(br, base, opt, theme) {
  const cx = await br.newContext(opt);
  await cx.addInitScript((t) => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', t); }, theme);
  for (const f of ['ath.json', 'ath_history.json']) await cx.route(`**/data/${f}*`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: fs.readFileSync(path.join(DATA, f)) }));
  const p = await cx.newPage(); p._errs = [];
  p.on('pageerror', (e) => p._errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') p._errs.push(m.text()); });
  await p.goto(base + '#ath'); await p.waitForSelector('#athTable tr.athr', { timeout: 30000 }); await p.waitForTimeout(800);
  return { cx, p };
}
// stato della vista 0, senza il riquadro del crack
const snap = (p) => p.evaluate(() => {
  const g = (id) => document.getElementById(id);
  const cls = (svg) => { const o = {}; if (svg) for (const e of svg.querySelectorAll('[class]')) { const c = e.getAttribute('class'); o[c] = (o[c] || 0) + 1; } return o; };
  return { rows: [...document.querySelectorAll('#athTable tr.athr')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()), det: (document.querySelector('#athTable tr.athdet') || {}).innerText || '',
    chartBox: !g('athChartBox').hidden, chartTitle: g('athChartTitle').textContent, chartCls: cls(g('athChart')), legend: g('athLegend').innerText.replace(/\s+/g, ' '),
    pk: g('pkBody') ? g('pkBody').innerText.replace(/\s+/g, ' ') : '', pkCls: cls(g('pkBody')), pkOrder: g('pkOrder') ? g('pkOrder').innerText : '', sw: document.documentElement.scrollWidth, vw: innerWidth };
});

(async () => {
  const br = await chromium.launch();
  for (const [vw, opt] of SIZES) for (const theme of ['dark', 'light']) {
    const nm = `${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`, touch = !!opt.hasTouch;
    const A = await open(br, B14, opt, theme), Bv = await open(br, B13, opt, theme);
    const run = async (p, tag) => {
      const o = { s0: await snap(p) };
      // ordinamento per data e ritorno
      const sb = p.locator('#athSort button');
      if (await sb.count() > 1) { await sb.nth(1).click(); await p.waitForTimeout(200); o.sortB = (await snap(p)).rows; await sb.nth(0).click(); await p.waitForTimeout(200); }
      // clic su una riga (petrolio, poi S&P 500)
      for (const id of ['WTI', 'SPX']) {
        const r = p.locator(`#athTable tr.athr[data-id="${id}"]`);
        await (touch ? r.tap() : r.click()); await p.waitForTimeout(600);
        o['row' + id] = await snap(p);
        // passaggio del mouse / tocco sul grafico del dettaglio
        const bb = await p.locator('#athChart').boundingBox();
        if (bb) {
          await p.locator('#athChart').scrollIntoViewIfNeeded(); const b2 = await p.locator('#athChart').boundingBox();
          if (touch) await p.touchscreen.tap(b2.x + b2.width * 0.5, b2.y + b2.height * 0.5); else await p.mouse.move(b2.x + b2.width * 0.5, b2.y + b2.height * 0.5);
          await p.waitForTimeout(150);
          o['tip' + id] = await p.evaluate(() => { const t = document.getElementById('athTip'); return t && !t.hidden ? t.innerText.replace(/\s+/g, ' ') : null; });
          if (!touch) { await p.mouse.move(b2.x + b2.width * 0.3, b2.y + b2.height * 0.5); await p.mouse.down(); await p.mouse.move(b2.x + b2.width * 0.45, b2.y + b2.height * 0.5, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300);
            o['zoom' + id] = await p.evaluate(() => [...document.querySelectorAll('#athChartBox .zchip, #athChartBox [class*=chip]')].filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.innerText).join('|'));
            await p.keyboard.press('Escape'); await p.waitForTimeout(250);
            o['zoomEsc' + id] = await p.evaluate(() => [...document.querySelectorAll('#athChartBox .zchip, #athChartBox [class*=chip]')].filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.innerText).join('|'));
          }
        }
      }
      if (tag === '14') { await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: path.join(OUT, `vista0-riga-${nm}.png`), fullPage: true }); }
      // linea del tempo: passaggio del mouse / tocco sul primo punto
      const dot = p.locator('#pkBody .pkdot').first();
      if (await dot.count()) { await dot.scrollIntoViewIfNeeded(); const d = await dot.boundingBox(); if (touch) await p.touchscreen.tap(d.x + d.width / 2, d.y + d.height / 2); else await p.mouse.move(d.x + d.width / 2, d.y + d.height / 2); await p.waitForTimeout(200);
        o.pkTip = await p.evaluate(() => [...document.querySelectorAll('#pkPanel .tip, #v-ath .tip')].filter((t) => !t.hidden && t.id !== 'crkTip').map((t) => t.innerText.replace(/\s+/g, ' ')).join('|')); }
      o.errs = p._errs;
      return o;
    };
    const a = await run(A.p, '14'), b = await run(Bv.p, '13');
    const eq = (k, f = (x) => x) => JSON.stringify(f(a[k])) === JSON.stringify(f(b[k]));
    rec(a.s0.rows.length === 9 && eq('s0', (s) => s.rows), nm, `tabella uguale alla 1.13.1 (${a.s0.rows.length} righe)`);
    rec(eq('sortB'), nm, 'ordinamento per data uguale');
    for (const id of ['WTI', 'SPX']) {
      const ra = a['row' + id], rb = b['row' + id];
      rec(ra.chartBox && JSON.stringify(ra.chartCls) === JSON.stringify(rb.chartCls) && ra.chartTitle === rb.chartTitle && ra.legend === rb.legend && ra.det === rb.det, nm,
        `clic su ${id}: dettaglio, titolo, grafico (${Object.entries(ra.chartCls).map(([k, v]) => k + ' ' + v).join(', ')}) e legenda uguali alla 1.13.1`);
      rec((ra.chartCls.vpbar || 0) > 0 === (rb.chartCls.vpbar || 0) > 0, nm, `${id}: profilo dei volumi ${ra.chartCls.vpbar || 0} barre (1.13.1: ${rb.chartCls.vpbar || 0})`);
      rec(a['tip' + id] && a['tip' + id] === b['tip' + id], nm, `${id}: riquadro del grafico «${a['tip' + id]}» uguale`);
      if (!touch) rec(a['zoom' + id] === b['zoom' + id] && a['zoomEsc' + id] === b['zoomEsc' + id], nm, `${id}: zoom «${a['zoom' + id]}», dopo Esc «${a['zoomEsc' + id]}» (1.13.1 «${b['zoom' + id]}», «${b['zoomEsc' + id]}»)`);
    }
    rec(a.s0.pk && a.s0.pk === b.s0.pk && JSON.stringify(a.s0.pkCls) === JSON.stringify(b.s0.pkCls) && a.s0.pkOrder === b.s0.pkOrder, nm, `linea del tempo dei massimi uguale (${Object.entries(a.s0.pkCls).map(([k, v]) => k + ' ' + v).join(', ')})`);
    rec(a.pkTip === b.pkTip, nm, `linea del tempo, riquadro sul primo punto uguale («${(a.pkTip || '').slice(0, 80)}»)`);
    rec(a.rowSPX.sw <= a.rowSPX.vw, nm, `nessuno scorrimento orizzontale con il grafico aperto (${a.rowSPX.sw}/${a.rowSPX.vw})`);
    rec(!a.errs.length, nm, `console 1.14.0 senza errori (${a.errs.join(' | ')}); 1.13.1: ${b.errs.length} errori`);
    await A.cx.close(); await Bv.cx.close();
  }
  // crack aperto (mouse sul minigrafico), poi clic su una riga e cambio di vista
  {
    const { cx, p } = await open(br, B14, SIZES[0][1], 'dark');
    const sb = await p.locator('#crkChart').boundingBox(); await p.locator('#crkChart').scrollIntoViewIfNeeded();
    const s2 = await p.locator('#crkChart').boundingBox(); await p.mouse.move(s2.x + s2.width * 0.4, s2.y + s2.height / 2); await p.waitForTimeout(100);
    await p.locator('#athTable tr.athr').first().click(); await p.waitForTimeout(500);
    const st = await p.evaluate(() => ({ tip: !document.getElementById('crkTip').hidden, box: !document.getElementById('athChartBox').hidden, pts: (document.querySelector('#crkChart path.crk-l').getAttribute('d').match(/[ML]/g) || []).length }));
    rec(!st.tip && st.box && st.pts > 200, 'interazione', `riquadro del crack aperto e clic su una riga: dettaglio aperto, riquadro del crack chiuso, minigrafico ridisegnato (${st.pts} punti)`);
    await p.keyboard.press('1'); await p.waitForTimeout(300); await p.goBack(); await p.waitForTimeout(800);
    const back = await p.evaluate(() => ({ view: location.hash, val: document.getElementById('crkVal').textContent, pts: document.querySelector('#crkChart path.crk-l') ? 1 : 0 }));
    rec(back.val !== '—' && back.pts, 'interazione', `cambio di vista e ritorno (${back.view}): riquadro ancora pieno («${back.val}»)`);
    // ridimensionamento: 1440 → 700 → 1440
    const fsz = () => p.evaluate(() => { const svg = document.getElementById('crkChart'); const t = svg.querySelector('text'); const r = svg.getBoundingClientRect(); return { px: +(parseFloat(getComputedStyle(t).fontSize) * svg.getScreenCTM().a).toFixed(1), vb: svg.getAttribute('viewBox'), w: Math.round(r.width), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
    const f0 = await fsz(); await p.setViewportSize({ width: 700, height: 900 }); await p.waitForTimeout(700); const f1 = await fsz();
    await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(700); const f2 = await fsz();
    rec(f1.px >= 9 && f2.px >= 9 && f1.sw <= f1.vw, 'ridimensionamento', `1440 → 700 → 1440: etichette ${f0.px} → ${f1.px} → ${f2.px} px, viewBox ${f0.vb} → ${f1.vb} → ${f2.vb}`);
    rec(!p._errs.length, 'interazione', `console senza errori (${p._errs.join(' | ')})`);
    await cx.close();
  }
  // rotazione del telefono: 390×844 → 844×390
  {
    const { cx, p } = await open(br, B14, SIZES[2][1], 'light');
    const g = () => p.evaluate(() => { const svg = document.getElementById('crkChart'); const r = svg.getBoundingClientRect(); return { px: +(10 * svg.getScreenCTM().a).toFixed(1), vb: svg.getAttribute('viewBox'), w: Math.round(r.width), sw: document.documentElement.scrollWidth, vw: innerWidth }; });
    const r0 = await g(); await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(700); const r1 = await g();
    rec(r1.px >= 9 && r1.sw <= r1.vw, 'rotazione', `390 → 844: etichette ${r0.px} → ${r1.px} px, viewBox ${r0.vb} → ${r1.vb}, svg ${r0.w} → ${r1.w} px`);
    await p.locator('#crkBox').scrollIntoViewIfNeeded(); const bb = await p.locator('#crkBox').boundingBox();
    await p.screenshot({ path: path.join(OUT, 'riquadro-844x390-chiaro.png'), clip: { x: 0, y: Math.max(0, bb.y - 4), width: 844, height: Math.min(390, bb.height + 8) } });
    await cx.close();
  }
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'u2-esito.json'), JSON.stringify(res, null, 1));
  console.log(`\n${res.filter((r) => r.ok).length} ok, ${res.filter((r) => !r.ok).length} falliti`);
})();
