// Archivio della pagina pubblica «Index updates» di STOXX per un intervallo di mesi: sceglie «From Date» e «To Date»
// nel modulo visibile, preme SEARCH e sfoglia le pagine dei risultati con i numeri di pagina (10 righe per pagina),
// con una pausa tra una pagina e l'altra. Stampa «data | titolo | link» (il link c'è solo per i file pubblici;
// i comunicati sulle singole società richiedono il login e non hanno link).
// Uso: NODE_PATH=/opt/node-tools/node_modules node archivio_mese.cjs "October 2026" "October 2026" > risultati/index_updates_ottobre.txt
const { chromium } = require('playwright');
const [from, to] = process.argv.slice(2);
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const p = await (await b.newContext({ locale: 'en-GB' })).newPage();
  await p.goto('https://www.stoxx.com/web/stoxxcom/index-updates', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForTimeout(6000);
  await p.evaluate(([f, t]) => {
    document.querySelector('input[id$="_fromDate"]').value = f;
    document.querySelector('input[id$="_toDate"]').value = t;
  }, [from, to]);
  await p.locator('input[id$="_search"][value="SEARCH"]').click();
  await p.waitForTimeout(7000);
  const seen = new Set();
  for (let page = 1; page <= 40; page++) {
    const rows = await p.evaluate(() => {
      const out = [];
      for (const tr of document.querySelectorAll('tr')) {
        const td = [...tr.querySelectorAll('td')].map((x) => x.innerText.trim());
        if (td.length >= 2 && /^[A-Z][a-z]{2}\. \d{2}, \d{4}$/.test(td[0]) && td[1]) {
          const links = [...tr.querySelectorAll('a')].map((a) => a.href).filter((h) => h && !h.endsWith('#'));
          out.push(`${td[0]} | ${td[1]} | ${links.join(' ')}`);
        }
      }
      return out;
    });
    let nuove = 0;
    for (const r of rows) if (!seen.has(r)) { seen.add(r); nuove++; console.log(r); }
    if (page > 1 && nuove === 0) break;
    // pagina successiva: il numero nella barra delle pagine dell'archivio (#Pagination)
    const next = p.locator(`#Pagination li[data-indexpageid="${page + 1}"]`).first();
    if (!(await next.count())) break;
    await next.click().catch(() => {});
    await p.waitForTimeout(3500);
  }
  console.error('righe', seen.size);
  await b.close();
})();
