// QA indipendente 1.14.0, punto 5: testi del riquadro, del bottone «i», della riga delle fonti e della guida.
// - raccoglie i testi nuovi (app e guida) e cerca le frasi richieste (future/spot, solo riferimento, backtest senza anticipo)
//   e le parole che suonano come un segnale (allarme, attenzione, rischio, compra, vendi, warning, pericolo, segnale positivo…);
// - guida: ancore #crack-spread, #credito-petrolio, #fonti-ath esistono; i link interni dei testi nuovi portano a id esistenti;
//   nessuno scorrimento orizzontale a 1440 e 390, temi chiaro e scuro; screenshot del paragrafo.
// Uso: BASE=http://127.0.0.1:8841/ NODE_PATH=$(npm root -g) node u4-testi.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://127.0.0.1:8841/';
const OUT = path.join(__dirname, 'shots');
const res = [];
const rec = (ok, id, msg) => { res.push({ ok, id, msg }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id}: ${msg}`); };
const BAD = /\b(allarm\w*|attenzion\w*|rischi\w*|compra\w*|vend[ie]\w*|warning|pericol\w*|segnale (?:di|positivo|negativo|d'acquisto|di vendita)|soglia critica|avviso|entra\w*|esci\w*|bullish|bearish|rialzist\w*|ribassist\w*)\b/i;

(async () => {
  const br = await chromium.launch();
  const cx = await br.newContext({ viewport: { width: 1440, height: 900 } });
  await cx.addInitScript(() => { localStorage.setItem('sm.introSeen', 'true'); localStorage.setItem('antigravity-theme', 'dark'); });
  const p = await cx.newPage();
  await p.goto(BASE + '#ath'); await p.waitForSelector('#athTable tr.athr'); await p.waitForTimeout(500);
  const app = await p.evaluate(() => ({ title: document.querySelector('#crkBox h3').textContent, note: document.getElementById('crkNote').textContent, help: document.getElementById('crkHelp').textContent,
    src: document.getElementById('athSrc').textContent, aria: document.getElementById('crkChart').getAttribute('aria-label'), facts: document.getElementById('crkFacts').textContent }));
  await p.goto(BASE + 'guida.html'); await p.waitForTimeout(500);
  const gd = await p.evaluate(() => {
    const c = document.getElementById('crack-spread');
    let t = ''; let e = c; while (e && !(e !== c && /^H[23]$/.test(e.tagName))) { t += e.textContent + ' '; e = e.nextElementSibling; if (e && e.classList.contains('muted') && /crack-spread/.test(e.textContent)) { t += e.textContent; break; } }
    const li = [...document.querySelectorAll('li')].find((l) => /crack spread 3-2-1/i.test(l.textContent) && /Sotto la tabella/.test(l.textContent));
    const fonti = document.getElementById('fonti-ath') ? document.getElementById('fonti-ath').nextElementSibling.textContent : '';
    // link interni nei testi nuovi
    const scope = [c, c && c.nextElementSibling, c && c.nextElementSibling && c.nextElementSibling.nextElementSibling, li].filter(Boolean);
    const links = scope.flatMap((x) => [...x.querySelectorAll('a[href^="#"]')]).map((a) => ({ h: a.getAttribute('href'), ok: !!document.getElementById(a.getAttribute('href').slice(1)) }));
    return { ids: ['crack-spread', 'credito-petrolio', 'fonti-ath', 'massimi'].map((i) => [i, !!document.getElementById(i)]), crack: t, li: li ? li.textContent : '', fonti, links };
  });
  console.log('\n--- testi dell\'app ---\n' + Object.entries(app).map(([k, v]) => `${k}: ${v}`).join('\n'));
  console.log('\n--- guida #crack-spread ---\n' + gd.crack + '\n--- guida, voce nella sezione massimi ---\n' + gd.li + '\n');
  rec(gd.ids.every(([, v]) => v), 'guida', `ancore ${gd.ids.map(([i, v]) => `#${i} ${v ? 'c\'è' : 'MANCA'}`).join(', ')}`);
  rec(gd.links.every((l) => l.ok), 'guida', `link interni dei testi nuovi: ${gd.links.map((l) => `${l.h} ${l.ok ? 'ok' : 'ROTTO'}`).join(', ')}`);
  // contenuti richiesti
  const need = [
    ['titolo: future e solo riferimento', /future/i.test(app.title) && /solo riferimento/i.test(app.title)],
    ['nota: solo riferimento e nessun segnale', /solo riferimento/.test(app.note) && /nessun segnale/.test(app.note)],
    ['nota: nel backtest non ha anticipato petrolio né borsa', /non ha anticipato né il petrolio né i cali dell'S&P 500/.test(app.note)],
    ['«i»: crack dei future, lo spot può differire', /dei future/.test(app.help) && /spot/.test(app.help) && /differire/.test(app.help)],
    ['«i»: backtest senza anticipo e solo riferimento', /non ha anticipato/.test(app.help) && /solo come riferimento/.test(app.help)],
    ['nota del riquadro: dice future (non spot)', /future/.test(app.note)],
    ['nota del riquadro: dice che lo spot può differire', /spot/.test(app.note)],
    ['guida #crack-spread: non è un segnale', /non è un segnale/.test(gd.crack)],
    ['guida #crack-spread: future e spot diversi', /non è quello spot/.test(gd.crack)],
    ['guida #crack-spread: solo come riferimento', /solo come riferimento/.test(gd.crack)],
    ['guida #crack-spread: dice «non ha anticipato» in chiaro', /non ha anticipato/.test(gd.crack)],
    ['guida, voce dei massimi: solo riferimento e non ha anticipato', /solo come riferimento/.test(gd.li) && /non ha anticipato/.test(gd.li)],
    ['fonti: future, diverso dallo spot EIA', /RB=F/.test(gd.fonti) && /spot di EIA/.test(gd.fonti)],
  ];
  for (const [m, ok] of need) rec(ok, 'testi', m);
  for (const [k, v] of [...Object.entries(app), ['guida crack', gd.crack], ['guida voce massimi', gd.li]]) {
    const m = v.match(new RegExp(BAD.source, 'gi'));
    rec(!m, 'parole', `${k}: ${m ? 'trovate «' + m.join('», «') + '»' : 'nessuna parola da segnale'}`);
  }
  const est = gd.crack.match(/[^.]*estrem[^.]*\./g);
  console.log('frasi con «estremo» nella guida:', est);
  // aspetto della guida
  await cx.close();
  for (const [vw, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) for (const theme of ['dark', 'light']) {
    const c = await br.newContext(opt);
    await c.addInitScript((t) => { localStorage.setItem('antigravity-theme', t); }, theme);
    const q = await c.newPage(); const errs = []; q.on('pageerror', (e) => errs.push(e.message));
    await q.goto(BASE + 'guida.html#crack-spread'); await q.waitForTimeout(800);
    const s = await q.evaluate(() => { const r = document.getElementById('crack-spread').getBoundingClientRect(); return { top: r.top, sw: document.documentElement.scrollWidth, vw: innerWidth, vh: innerHeight }; });
    const nm = `${vw}-${theme === 'dark' ? 'scuro' : 'chiaro'}`;
    rec(s.top >= -2 && s.top < s.vh && s.sw <= s.vw && !errs.length, 'guida ' + nm, `guida.html#crack-spread: paragrafo a ${Math.round(s.top)} px, scorrimento ${s.sw}/${s.vw}, errori ${errs.length}`);
    await q.screenshot({ path: path.join(OUT, `guida-crack-${nm}.png`) });
    await c.close();
  }
  await br.close();
  fs.writeFileSync(path.join(__dirname, 'u4-esito.json'), JSON.stringify(res, null, 1));
  console.log(`\n${res.filter((r) => r.ok).length} ok, ${res.filter((r) => !r.ok).length} falliti`);
})();
