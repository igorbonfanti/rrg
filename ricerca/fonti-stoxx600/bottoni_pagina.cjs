// Come link_pagina.cjs, ma elenca anche i pulsanti (button) con testo di download e prova a cliccarli
// registrando le richieste di rete e i file scaricati: serve a capire DA DOVE viene un file offerto dalla pagina.
// Uso: NODE_PATH=... node bottoni_pagina.cjs URL REGEX_TESTO_PULSANTE
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], re = new RegExp(process.argv[3] || 'download|herunterladen|export', 'i');
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const ctx = await b.newContext({ acceptDownloads: true, locale: 'de-DE' });
  const p = await ctx.newPage();
  const reqs = [];
  p.on('request', (r) => { if (!/\.(js|css|png|jpg|svg|woff2?|gif)(\?|$)/.test(r.url())) reqs.push(r.method() + ' ' + r.url()); });
  p.on('download', (d) => console.log('DOWNLOAD', d.url(), d.suggestedFilename()));
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => console.log('goto:', e.message));
  await p.waitForTimeout(8000);
  for (const t of ['Privatanleger', 'Private Investor', 'Alle akzeptieren', 'Akzeptieren', 'Accept all', 'Bestätigen', 'Confirm', 'Zustimmen']) {
    const el = p.getByRole('button', { name: t }).first();
    if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); await p.waitForTimeout(1500); }
  }
  await p.waitForTimeout(3000);
  const btns = p.locator('button, [role=button]');
  const n = await btns.count();
  for (let i = 0; i < n; i++) {
    const t = ((await btns.nth(i).innerText().catch(() => '')) || (await btns.nth(i).getAttribute('aria-label')) || '').trim().replace(/\s+/g, ' ');
    if (!re.test(t)) continue;
    const vis = await btns.nth(i).isVisible().catch(() => false);
    console.log(vis ? 'VIS' : 'hid', 'button', JSON.stringify(t.slice(0, 80)));
    if (vis && process.env.CLICK) {
      const before = reqs.length;
      await btns.nth(i).click().catch((e) => console.log('click:', e.message.slice(0, 80)));
      await p.waitForTimeout(6000);
      reqs.slice(before).forEach((r) => console.log('   req', r.slice(0, 220)));
    }
  }
  await b.close();
})();
