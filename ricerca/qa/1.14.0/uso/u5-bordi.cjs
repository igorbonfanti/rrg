// QA indipendente 1.14.0: bordi del minigrafico. Intorno al primo e all'ultimo punto (±4 px, passo 0,5 px) dice se il
// riquadro dei valori compare e quale seduta mostra, col mouse (1440, 1024) e col tocco (768, 390).
// Uso: BASE=http://127.0.0.1:8841/ NODE_PATH=$(npm root -g) node u5-bordi.cjs
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8841/';
(async () => {
  const br = await chromium.launch();
  for (const [vw, opt] of [['1440', { viewport: { width: 1440, height: 900 } }], ['1024', { viewport: { width: 1024, height: 768 } }], ['768', { viewport: { width: 768, height: 1024 }, isMobile: true, hasTouch: true }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
    const cx = await br.newContext(opt); await cx.addInitScript(() => { localStorage.setItem('sm.introSeen', 'true'); });
    const p = await cx.newPage(); await p.goto(BASE + '#ath'); await p.waitForSelector('#athTable tr.athr'); await p.waitForTimeout(500);
    await p.locator('#crkChart').scrollIntoViewIfNeeded();
    const g = await p.evaluate(() => { const svg = document.getElementById('crkChart'); const d = svg.querySelector('path.crk-l').getAttribute('d').match(/[ML][^ML]+/g); const m = svg.getScreenCTM(); const f = (s) => { const [x, y] = s.slice(1).trim().split(/\s+/).map(Number); return [m.a * x + m.e, m.d * y + m.f]; }; const hr = svg.querySelector('rect').getBoundingClientRect(); return { a: f(d[0]), z: f(d[d.length - 1]), hit: [hr.left, hr.right] }; });
    const touch = !!opt.hasTouch; const out = [];
    for (const [lab, [X0, Y]] of [['primo', g.a], ['ultimo', g.z]]) {
      const row = [];
      for (let dx = -4; dx <= 4; dx += 0.5) {
        if (touch) { await p.touchscreen.tap(5, 5); await p.waitForTimeout(40); await p.touchscreen.tap(X0 + dx, Y); } else { await p.mouse.move(5, 5); await p.waitForTimeout(30); await p.mouse.move(X0 + dx, Y); }
        await p.waitForTimeout(50);
        const t = await p.evaluate(() => { const t = document.getElementById('crkTip'); return t.hidden ? '-' : t.innerText.match(/\d\d\/\d\d/)[0]; });
        row.push(`${dx >= 0 ? '+' : ''}${dx}:${t}`);
      }
      out.push(`${lab} punto x=${X0.toFixed(2)} (area sensibile ${g.hit[0].toFixed(2)}–${g.hit[1].toFixed(2)}): ${row.join(' ')}`);
    }
    console.log(`${vw} ${touch ? 'tocco' : 'mouse'}\n  ${out.join('\n  ')}`);
    await cx.close();
  }
  await br.close();
})();
