// Pagina Amundi Core Stoxx Europe 600: apre la scheda «Zusammensetzung», elenca i comandi di download visibili e,
// cliccandoli, registra da dove arriva il file (link pubblico o chiamata interna della pagina).
const { chromium } = require('playwright');
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const ctx = await b.newContext({ acceptDownloads: true, locale: 'de-DE' });
  const p = await ctx.newPage();
  const reqs = [];
  p.on('request', (r) => { if (/api|xls|csv|holding|composition/i.test(r.url()) && !/\.(js|css|png|svg|woff)/.test(r.url())) reqs.push(r.method() + ' ' + r.url()); });
  p.on('download', (d) => console.log('DOWNLOAD', d.url(), d.suggestedFilename()));
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => console.log('goto', e.message));
  await p.waitForTimeout(10000);
  for (const t of ['Alle akzeptieren', 'Akzeptieren', 'Accept', 'Privatanleger', 'Bestätigen', 'Weiter']) {
    const el = p.getByRole('button', { name: t }).first();
    if (await el.isVisible().catch(() => false)) { await el.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(1500); }
  }
  const tab = p.getByText('ZUSAMMENSETZUNG', { exact: false }).first();
  await tab.click({ timeout: 5000 }).catch((e) => console.log('tab', e.message.slice(0, 60)));
  await p.waitForTimeout(6000);
  const items = await p.$$eval('a,button', (xs) => xs.filter((x) => x.offsetWidth || x.offsetHeight).map((x) => ({ tag: x.tagName, t: (x.innerText || x.getAttribute('aria-label') || x.title || '').trim().replace(/\s+/g, ' ').slice(0, 80), h: x.href || '' })));
  for (const it of items) if (/download|herunterladen|xls|csv|vollständig|alle positionen|export/i.test(it.t + it.h) && !/pdfDocuments/.test(it.h)) console.log(it.tag, JSON.stringify(it.t), it.h);
  const before = reqs.length;
  const btn = p.getByText(/vollständige|Download|Herunterladen/i).filter({ hasNot: p.locator('a[href*=pdfDocuments]') });
  const n = await btn.count();
  for (let i = 0; i < Math.min(n, 4); i++) {
    const t = (await btn.nth(i).innerText().catch(() => '')).trim();
    if (!(await btn.nth(i).isVisible().catch(() => false))) continue;
    console.log('click', JSON.stringify(t.slice(0, 60)));
    await btn.nth(i).click({ timeout: 5000 }).catch((e) => console.log('  click err', e.message.slice(0, 60)));
    await p.waitForTimeout(5000);
  }
  reqs.slice(0).forEach((r) => console.log('req', r.slice(0, 200)));
  await b.close();
})();
