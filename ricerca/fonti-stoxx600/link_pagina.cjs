// Apre una pagina prodotto in un browser vero (Playwright) e stampa i link di download visibili
// (testo + href), per verificare che un file sia offerto a chiunque dalla pagina, senza login.
// Uso: NODE_PATH=... node link_pagina.cjs URL [filtro-regex]
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2], re = new RegExp(process.argv[3] || 'download|export|xls|csv|holding|constituent|position|bestand', 'i');
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const ctx = await b.newContext({ ignoreHTTPSErrors: false, locale: 'de-DE' });
  const p = await ctx.newPage();
  const seen = [];
  p.on('download', (d) => seen.push('DOWNLOAD ' + d.url()));
  await p.goto(url, { waitUntil: 'networkidle', timeout: 90000 }).catch((e) => console.log('goto:', e.message));
  await p.waitForTimeout(4000);
  // eventuale finestra di scelta del tipo di investitore: si clicca solo «privato/private» se presente
  for (const t of ['Privatanleger', 'Private Investor', 'Private investor', 'Akzeptieren', 'Accept', 'Bestätigen', 'Confirm']) {
    const el = p.getByText(t, { exact: false }).first();
    if (await el.isVisible().catch(() => false)) { await el.click().catch(() => {}); await p.waitForTimeout(1500); }
  }
  await p.waitForTimeout(3000);
  const links = await p.$$eval('a', (as) => as.map((a) => ({ t: (a.innerText || a.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 80), h: a.href, vis: !!(a.offsetWidth || a.offsetHeight) })));
  for (const l of links) if (re.test(l.t + ' ' + l.h)) console.log(l.vis ? 'VIS ' : 'hid ', JSON.stringify(l.t), l.h);
  console.log('title:', await p.title());
  seen.forEach((s) => console.log(s));
  await b.close();
})();
