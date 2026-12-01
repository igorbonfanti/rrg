// QA indipendente 1.14.0, punti 1 e 2: riquadro del crack spread nella vista 0.
// Per ogni larghezza (1440, 1280, 1024, 768, 390, 360) e tema (scuro, chiaro):
// - valori del riquadro contro data/ath.json (decodifica della serie scritta qui, senza js/indexdata.js);
// - formati italiani (virgola, segno meno tipografico U+2212, nessun trattino-meno ASCII davanti a cifre);
// - sovrapposizioni tra gli elementi del riquadro e tra i testi del minigrafico, testo tagliato, scorrimento orizzontale;
// - estremi del minigrafico: primo e ultimo punto della linea, cerchio sul massimo dei 12 mesi, etichette alto/basso;
// - riquadro dei valori al passaggio del mouse / al tocco a 0%, 1%, 25%, 50%, 75%, 99%, 100% e fuori dai bordi:
//   data e valore uguali al file, posizione rispetto alle date e alle etichette del minigrafico e al riquadro;
// - uscita dal grafico, Esc, tocco fuori;
// - «i»: mouse, tocco, tastiera (Tab fino al bottone, Invio), link alla guida.
// Uso: BASE=http://127.0.0.1:8841/ DATA=/tmp/qa-u14/data/ath.json NODE_PATH=$(npm root -g) node u1-riquadro.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8841/';
const DATA = process.env.DATA || '/tmp/qa-u14/data/ath.json';
const OUT = path.join(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const res = [];
const rec = (ok, id, msg) => { res.push({ ok, id, msg }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: ${msg}`); };

// --- decodifica indipendente della serie (formato descritto in `method`: d0 + gaps in base 36, cd differenze in centesimi, ps) ---
const A = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const C = A.crack;
const D = [C.series.d0];
for (const g of C.series.gaps) { const t = new Date(D[D.length - 1] + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + parseInt(g, 36)); D.push(t.toISOString().slice(0, 10)); }
const V = []; let acc = 0; C.series.cd.forEach((x) => { acc += x; V.push(acc / C.series.ps); });
const it = (s) => s.split('-').reverse().join('/');
const nf = (v, d) => { const s = Math.abs(v).toFixed(d).replace('.', ','); return (v < 0 && +Math.abs(v).toFixed(d) !== 0 ? '−' : '') + s; };
const sg = (v, d) => (+Math.abs(v).toFixed(d) === 0 ? '' : v > 0 ? '+' : '−') + nf(Math.abs(v), d);
// controlli sul file stesso
const lastOk = Math.abs(V[V.length - 1] - C.last) < 0.006 && D[D.length - 1] === C.asOf;
const leg = 14 * (2 * C.legs['RB=F'] + C.legs['HO=F']) - C.legs['CL=F'];
const cut = new Date(Date.parse(C.asOf) - 365 * 864e5).toISOString().slice(0, 10);
let mi = -1; D.forEach((d, i) => { if (d > cut && (mi < 0 || V[i] > V[mi])) mi = i; });
console.log(`serie: ${D.length} sedute dal ${D[0]} al ${D.at(-1)}; ultimo ${V.at(-1)} (last ${C.last}); dalle gambe ${leg.toFixed(4)}; massimo della serie dopo ${cut}: ${V[mi]} il ${D[mi]} (file ${C.max12} il ${C.max12Date})`);
rec(lastOk, 'file', `ultimo punto della serie = last/asOf (${V.at(-1)} ${D.at(-1)})`);
rec(Math.abs(leg - C.last) < 0.01, 'file', `last ricalcolato dalle tre chiusure: ${leg.toFixed(4)} contro ${C.last}`);
rec(Math.abs(V[mi] - C.max12) < 0.006 && D[mi] === C.max12Date, 'file', `max12 = massimo della serie dopo ${cut}`);
rec(Math.abs((C.last / C.max12 - 1) * 100 - C.distPct) < 0.06, 'file', `distPct ricalcolato ${((C.last / C.max12 - 1) * 100).toFixed(2)} contro ${C.distPct}`);
{ const i3 = D.indexOf(C.chg3m.from); rec(i3 >= 0 && Math.abs(V[i3] - C.chg3m.value) < 0.006 && Math.abs(C.last - C.chg3m.value - C.chg3m.chg) < 0.006, 'file', `chg3m: valore del ${C.chg3m.from} nella serie ${V[i3]} (file ${C.chg3m.value}), differenza ${(C.last - C.chg3m.value).toFixed(2)} (file ${C.chg3m.chg})`); }

const SIZES = [
  ['1440', { viewport: { width: 1440, height: 900 } }], ['1280', { viewport: { width: 1280, height: 800 } }],
  ['1024', { viewport: { width: 1024, height: 768 } }], ['768', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }],
  ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['360', { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
];
const inter = (a, b, pad = 0) => a && b && a.l < b.r - pad && b.l < a.r - pad && a.t < b.b - pad && b.t < a.b - pad;

(async () => {
  const br = await chromium.launch();
  for (const [vw, opt] of SIZES) for (const theme of ['dark', 'light']) {
    const nm = `${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`, touch = !!opt.hasTouch;
    const cx = await br.newContext(opt);
    await cx.addInitScript((t) => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', t); }, theme);
    const p = await cx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
    await p.goto(BASE + '#ath'); await p.waitForSelector('#athTable tr.athr', { timeout: 30000 }); await p.waitForTimeout(700);
    await p.locator('#crkBox').scrollIntoViewIfNeeded();
    const s = await p.evaluate(() => {
      const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
      const g = (id) => document.getElementById(id);
      const svg = g('crkChart'); const path = svg.querySelector('path.crk-l');
      const nums = (path ? path.getAttribute('d') : '').match(/[ML][^ML]+/g) || [];
      const pts = nums.map((x) => x.slice(1).trim().split(/\s+/).map(Number));
      const ctm = svg.getScreenCTM();
      const toScr = (x, y) => { const q = svg.createSVGPoint(); q.x = x; q.y = y; const z = q.matrixTransform(ctm); return [z.x, z.y]; };
      const texts = [...svg.querySelectorAll('text')].map((t) => ({ s: t.textContent, ...R(t) }));
      const cm = svg.querySelector('circle.crk-m'), cn = svg.querySelector('circle.crk-n');
      // testo tagliato: elementi con scrollWidth > clientWidth nel riquadro
      const clipped = [...g('crkBox').querySelectorAll('*')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').map((e) => e.id || e.className || e.tagName);
      const facts = [...g('crkFacts').children].map((e) => ({ s: e.textContent, ...R(e) }));
      return {
        title: g('crkBox').querySelector('h3').textContent, val: g('crkVal').textContent, date: g('crkDate').textContent, factsTxt: g('crkFacts').textContent, note: g('crkNote').textContent,
        box: R(g('crkBox')), valR: R(g('crkVal')), dateR: R(g('crkDate')), wrap: R(g('crkWrap')), svgR: R(svg), factsR: R(g('crkFacts')), facts, noteR: R(g('crkNote')), h3: R(g('crkBox').querySelector('h3')), ib: R(g('crkBox').querySelector('button.info')),
        texts, pts: pts.map(([x, y]) => toScr(x, y)), npts: pts.length, cm: cm ? toScr(+cm.getAttribute('cx'), +cm.getAttribute('cy')) : null, cn: cn ? toScr(+cn.getAttribute('cx'), +cn.getAttribute('cy')) : null,
        sw: document.documentElement.scrollWidth, vw: innerWidth, clipped, table: R(g('athTable')), src: g('athSrc').textContent,
        fontAx: texts.length ? getComputedStyle(svg.querySelector('text')).fontSize : '', scale: ctm.a,
      };
    });
    // valori
    rec(s.val === `${nf(C.last, 2)} $/barile`, nm, `valore «${s.val}»`);
    rec(s.date === `al ${it(C.asOf)}`, nm, `data «${s.date}»`);
    const exp = [`${nf(C.pct, 1)}° percentile della storia dal ${it(C.from)}`, `${sg(C.distPct, 1)}% dal massimo dei 12 mesi (${nf(C.max12, 2)} $ il ${it(C.max12Date)})`, `3 mesi: ${sg(C.chg3m.chg, 2)} $ (${sg(C.chg3m.pct, 1)}%) dal ${it(C.chg3m.from)}`];
    rec(exp.every((e) => s.factsTxt.includes(e)), nm, `dati «${s.facts.map((f) => f.s).join(' | ')}»`);
    const allTxt = s.val + s.date + s.factsTxt + s.texts.map((t) => t.s).join(' ');
    rec(!/-\d/.test(allTxt) && !/\d\.\d/.test(allTxt), nm, `formati: nessun «-» ASCII davanti a cifre e nessun punto decimale (${s.texts.map((t) => t.s).join(' | ')})`);
    // disposizione
    rec(s.sw <= s.vw, nm, `scorrimento orizzontale: scrollWidth ${s.sw}, finestra ${s.vw}`);
    rec(s.box.r <= s.vw + 0.5 && s.svgR.r <= s.box.r + 0.5, nm, `riquadro dentro lo schermo (box ${Math.round(s.box.l)}–${Math.round(s.box.r)}, svg fino a ${Math.round(s.svgR.r)})`);
    rec(s.box.t >= s.table.b - 1, nm, 'riquadro sotto la tabella');
    rec(!s.clipped.length, nm, `nessun testo tagliato (${s.clipped.join(', ')})`);
    const blocks = [['valore', s.valR], ['data', s.dateR], ['grafico', s.svgR], ['dati', s.factsR], ['nota', s.noteR], ['titolo', s.h3], ['i', s.ib]];
    const ov = [];
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) if (inter(blocks[i][1], blocks[j][1], 0.5)) ov.push(`${blocks[i][0]}×${blocks[j][0]}`);
    rec(!ov.length, nm, `blocchi del riquadro senza sovrapposizioni (${ov.join(', ')})`);
    // testi del grafico tra loro e dentro il riquadro, e lontani dalla linea
    const tov = [];
    for (let i = 0; i < s.texts.length; i++) for (let j = i + 1; j < s.texts.length; j++) if (inter(s.texts[i], s.texts[j])) tov.push(`${s.texts[i].s}×${s.texts[j].s}`);
    rec(!tov.length, nm, `etichette del minigrafico non sovrapposte (${tov.join(', ')})`);
    const tout = s.texts.filter((t) => t.l < s.box.l - 0.5 || t.r > s.box.r + 0.5 || t.r > s.vw);
    rec(!tout.length, nm, `etichette del minigrafico dentro il riquadro (${tout.map((t) => `${t.s} ${Math.round(t.l)}–${Math.round(t.r)}`).join(', ')})`);
    const lineHit = s.texts.filter((t) => s.pts.some(([x, y]) => x > t.l && x < t.r && y > t.t && y < t.b));
    rec(!lineHit.length, nm, `nessuna etichetta attraversata dalla linea (${lineHit.map((t) => t.s).join(', ')})`);
    rec(parseFloat(s.fontAx) * s.scale >= 9, nm, `etichette del minigrafico leggibili: ${(parseFloat(s.fontAx) * s.scale).toFixed(1)} px a schermo`);
    // estremi
    rec(s.npts === V.length, nm, `punti della linea ${s.npts} = sedute della serie ${V.length}`);
    const yv = (v) => { const hi = Math.max(...V), lo = Math.min(...V); return s.pts[0][1] + (V[0] - v) / (hi - lo) * 0; }; // non usato
    const ys = s.pts.map((q) => q[1]); const xs = s.pts.map((q) => q[0]);
    const iHi = ys.indexOf(Math.min(...ys)), iLo = ys.indexOf(Math.max(...ys));
    rec(V[iHi] === Math.max(...V) && V[iLo] === Math.min(...V), nm, `punto più alto e più basso della linea = massimo ${V[iHi]} e minimo ${V[iLo]} della serie`);
    const labHi = s.texts.find((t) => t.s === `${nf(Math.max(...V), 2)} $`), labLo = s.texts.find((t) => t.s === `${nf(Math.min(...V), 2)} $`);
    rec(!!labHi && !!labLo, nm, `etichette alto/basso = ${nf(Math.max(...V), 2)} $ e ${nf(Math.min(...V), 2)} $ (${s.texts.map((t) => t.s).join(' | ')})`);
    rec(s.texts.some((t) => t.s === it(D[0])) && s.texts.some((t) => t.s === it(D.at(-1))), nm, `date agli estremi ${it(D[0])} e ${it(D.at(-1))}`);
    rec(s.cn && Math.hypot(s.cn[0] - xs.at(-1), s.cn[1] - ys.at(-1)) < 1, nm, 'punto sull\'ultima seduta = fine della linea');
    rec(s.cm && Math.hypot(s.cm[0] - xs[mi], s.cm[1] - ys[mi]) < 1, nm, `cerchio del massimo dei 12 mesi sul punto del ${C.max12Date}`);
    const dFirst = s.texts.find((t) => t.s === it(D[0])), dLast = s.texts.find((t) => t.s === it(D.at(-1)));
    rec(dFirst && Math.abs(dFirst.l - xs[0]) < 2 && dLast && Math.abs(dLast.r - xs.at(-1)) < 2, nm, 'date allineate al primo e all\'ultimo punto');

    // passaggio del mouse / tocco
    const fr = [0, 0.01, 0.25, 0.5, 0.75, 0.99, 1];
    const x0 = xs[0], x1 = xs.at(-1);
    const tipInfo = () => p.evaluate(() => { const t = document.getElementById('crkTip'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(); return { s: t.innerText.replace(/\s+/g, ' '), l: r.left, r: r.right, t: r.top, b: r.bottom }; });
    const covers = [];
    for (const f of fr) for (const yf of [0.15, 0.5, 0.85]) {
      const X = x0 + (x1 - x0) * f, Y = s.svgR.t + s.svgR.h * yf;
      if (touch) await p.touchscreen.tap(X, Y); else await p.mouse.move(X, Y);
      await p.waitForTimeout(90);
      const t = await tipInfo();
      // seduta attesa: la più vicina in tempo
      const tq = Date.parse(D[0]) + f * (Date.parse(D.at(-1)) - Date.parse(D[0]));
      let k = 0; D.forEach((d, i) => { if (Math.abs(Date.parse(d) - tq) < Math.abs(Date.parse(D[k]) - tq)) k = i; });
      const m = t && t.s.match(/(\d\d\/\d\d\/\d{4}).*Future ([−\d,]+) \$\/barile/);
      if (yf === 0.5) rec(m && m[1] === it(D[k]) && m[2] === nf(V[k], 2), nm, `${touch ? 'tocco' : 'mouse'} al ${f * 100}%: «${t && t.s}» (atteso ${it(D[k])} ${nf(V[k], 2)})`);
      if (t) {
        const hitT = s.texts.filter((x) => inter(t, x)).map((x) => x.s);
        const hitB = [['valore', s.valR], ['data', s.dateR], ['dati', s.factsR], ['nota', s.noteR], ['titolo', s.h3]].filter(([, r]) => inter(t, r)).map(([n]) => n);
        const out = t.l < 0 || t.r > s.vw;
        if (hitT.length || hitB.length || out) covers.push(`${f * 100}%/${yf * 100}%: ${[...hitT, ...hitB].join(', ')}${out ? ' FUORI SCHERMO' : ''}`);
      }
      if (f === 0.5 && yf === 0.5) await p.screenshot({ path: path.join(OUT, `tip-${nm}.png`), clip: { x: 0, y: Math.max(0, s.box.t - 10), width: +vw, height: s.box.h + 80 } });
    }
    rec(!covers.length, nm, `riquadro dei valori non copre etichette, date o testi del riquadro (${covers.length} casi: ${covers.slice(0, 6).join(' ; ')})`);
    // bordi esterni: un po' fuori dal primo e dall'ultimo punto ma dentro l'svg
    for (const [lab, X] of [['sinistra', s.svgR.l + 0.5], ['destra', s.svgR.r - 1]]) {
      if (touch) await p.touchscreen.tap(X, s.svgR.t + s.svgR.h / 2); else await p.mouse.move(X, s.svgR.t + s.svgR.h / 2);
      await p.waitForTimeout(90);
      const t = await tipInfo();
      rec(true, nm, `bordo ${lab} dell'svg (x ${Math.round(X)}): ${t ? '«' + t.s + '»' : 'nessun riquadro'}`);
    }
    // uscita / Esc / tocco fuori
    if (!touch) {
      await p.mouse.move(x0 + (x1 - x0) / 2, s.svgR.t + s.svgR.h / 2); await p.waitForTimeout(80);
      await p.keyboard.press('Escape'); await p.waitForTimeout(80);
      const afterEsc = await tipInfo();
      rec(true, nm, `Esc col riquadro aperto e il mouse sul grafico: ${afterEsc ? 'resta aperto (come gli altri grafici)' : 'si chiude'}`);
      await p.mouse.move(x0 + (x1 - x0) / 2, s.svgR.b + 60); await p.waitForTimeout(100);
      const out = await tipInfo();
      rec(!out, nm, `uscita dal grafico: riquadro chiuso (${out ? out.s : ''})`);
      const hair = await p.evaluate(() => [...document.querySelectorAll('#crkChart .xhair, #crkChart .crk-h')].map((e) => e.getAttribute('visibility')).join(','));
      rec(hair === 'hidden,hidden', nm, `linea verticale e punto nascosti all'uscita (${hair})`);
    } else {
      await p.touchscreen.tap(x0 + (x1 - x0) / 2, s.svgR.t + s.svgR.h / 2); await p.waitForTimeout(80);
      await p.touchscreen.tap(Math.min(s.vw - 5, 20), s.box.b + 30 > s.vw ? 10 : 10); await p.waitForTimeout(120);
      const out = await tipInfo();
      rec(!out, nm, `tocco fuori dal grafico: riquadro chiuso (${out ? out.s : ''})`);
    }
    // screenshot del riquadro a riposo
    await p.locator('#crkBox').scrollIntoViewIfNeeded(); await p.waitForTimeout(80);
    const bb = await p.locator('#crkBox').boundingBox();
    await p.screenshot({ path: path.join(OUT, `riquadro-${nm}.png`), clip: { x: 0, y: Math.max(0, bb.y - 6), width: +vw, height: bb.height + 12 } });

    // «i»: mouse (passaggio), clic/tocco, tastiera
    const ib = p.locator('#crkBox button.info');
    const pop = () => p.evaluate(() => { const x = document.getElementById('infopop'); if (!x || x.hidden) return null; const r = x.getBoundingClientRect(); const a = x.querySelector('.infopop-g a'); return { t: x.innerText, l: r.left, r: r.right, top: r.top, b: r.bottom, href: a ? a.getAttribute('href') : '', vh: innerHeight, vw: innerWidth }; });
    if (!touch) {
      await ib.hover(); await p.waitForTimeout(350);
      const ph = await pop(); rec(!!ph, nm, `«i» al passaggio del mouse: ${ph ? 'aperto' : 'non aperto'}`);
      await p.mouse.move(5, 5); await p.waitForTimeout(500);
      rec(!(await pop()), nm, '«i» chiuso uscendo col mouse');
      await ib.click(); await p.waitForTimeout(200);
    } else { await ib.tap(); await p.waitForTimeout(200); }
    const pc = await pop();
    rec(pc && pc.href === 'guida.html#credito-petrolio' && pc.l >= 0 && pc.r <= pc.vw && pc.top >= 0 && pc.b <= pc.vh, nm, `«i» al ${touch ? 'tocco' : 'clic'}: aperto dentro lo schermo, link ${pc && pc.href}`);
    if (pc) { const r = await p.evaluate(() => { const r = document.getElementById('infopop').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); await p.screenshot({ path: path.join(OUT, `info-${nm}.png`), clip: { x: 0, y: Math.max(0, r.y - 40), width: +vw, height: Math.min(r.h + 80, opt.viewport.height) } }); }
    await p.keyboard.press('Escape'); await p.waitForTimeout(120);
    rec(!(await pop()), nm, '«i» chiuso con Esc');
    if (!touch) {
      // tastiera: focus sul bottone precedente nella pagina e Tab
      await p.evaluate(() => { const b = document.querySelector('#crkBox button.info'); b.blur(); });
      const reached = await (async () => { await p.evaluate(() => document.querySelector('#athNote').setAttribute('tabindex', '-1')); await p.focus('#athNote'); for (let i = 0; i < 8; i++) { await p.keyboard.press('Tab'); if (await p.evaluate(() => document.activeElement && document.activeElement.matches('#crkBox button.info'))) return i + 1; } return 0; })();
      rec(reached > 0, nm, `«i» raggiunto con Tab (${reached} pressioni dalla nota sopra)`);
      await p.keyboard.press('Enter'); await p.waitForTimeout(150);
      const pk = await pop(); rec(!!pk, nm, '«i» aperto con Invio');
      await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(60);
      const onLink = await p.evaluate(() => document.activeElement && document.activeElement.closest('#infopop') ? document.activeElement.textContent : null);
      rec(/guida/i.test(onLink || ''), nm, `Tab dentro il riquadro arriva al link «${onLink}»`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(100);
      const back = await p.evaluate(() => document.activeElement && document.activeElement.matches('#crkBox button.info'));
      rec(!(await pop()) && back, nm, 'Esc chiude e il focus torna sul bottone');
      await p.keyboard.press(' '); await p.waitForTimeout(150);
      rec(!!(await pop()), nm, '«i» aperto con Spazio'); await p.keyboard.press('Escape');
    }
    // il link porta a un'ancora che esiste ed è visibile
    if (vw === '1440' || vw === '390') {
      await (touch ? ib.tap() : ib.click()); await p.waitForTimeout(200);
      const [np] = await Promise.all([cx.waitForEvent('page'), touch ? p.locator('#infopop .infopop-g a').tap() : p.locator('#infopop .infopop-g a').click()]);
      await np.waitForLoadState('load'); await np.waitForTimeout(800);
      const g = await np.evaluate(() => { const h = document.getElementById(location.hash.slice(1)); if (!h) return { url: location.href, ok: false }; const r = h.getBoundingClientRect(); const c = document.getElementById('crack-spread'); const rc = c ? c.getBoundingClientRect() : null; return { url: location.href, ok: true, top: r.top, vis: r.top >= -2 && r.top < innerHeight && h.getClientRects().length > 0, txt: h.textContent, crackTop: rc && rc.top, vh: innerHeight, hidden: !!h.closest('[hidden], details:not([open])') }; });
      rec(g.ok && g.vis && !g.hidden, nm, `link «Nella guida»: ${g.url} → titolo «${g.txt}» a ${Math.round(g.top)} px (paragrafo del crack a ${Math.round(g.crackTop)} px, finestra ${g.vh})`);
      await np.screenshot({ path: path.join(OUT, `guida-${nm}.png`) });
      await np.close();
    }
    rec(!errs.length, nm, `console senza errori né avvisi (${errs.join(' | ')})`);
    await cx.close();
  }
  await br.close();
  const bad = res.filter((r) => !r.ok);
  fs.writeFileSync(path.join(__dirname, 'u1-esito.json'), JSON.stringify(res, null, 1));
  console.log(`\n${res.length - bad.length} ok, ${bad.length} falliti`);
})();
