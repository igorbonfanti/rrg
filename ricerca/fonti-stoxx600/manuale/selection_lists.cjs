// Pagina pubblica «Selection lists» di STOXX: sceglie i mesi e il simbolo dell'indice nel modulo visibile
// (come una persona), preme il pulsante di ricerca e stampa le righe della tabella con i link ai file.
// STOXX dichiara libero l'accesso ai soli file con prefisso «slpublic»; gli altri sono per i licenziatari e non si aprono.
// Uso: NODE_PATH=/opt/node-tools/node_modules node selection_lists.cjs "October 2026" "December 2026" SXXP
const { chromium } = require('playwright');
const [from, to, sym] = process.argv.slice(2);
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const p = await (await b.newContext({ locale: 'en-GB' })).newPage();
  await p.goto('https://www.stoxx.com/web/stoxxcom/selection-lists', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForTimeout(8000);
  await p.evaluate(([f, t]) => { document.getElementById('fromdatemonth').value = f; document.getElementById('todatemonth').value = t; }, [from, to]);
  if (sym) await p.fill('#symbols', sym);
  // il pulsante di ricerca della scheda STOXX
  const btn = p.locator('.stoxxTabContent input[name=go]');
  await btn.click().catch((e) => console.error('click', e.message));
  await p.waitForTimeout(10000);
  const rows = await p.evaluate(() => [...document.querySelectorAll('.stoxxTabContent tr')].map((tr) => {
    const td = [...tr.querySelectorAll('td,th')].map((x) => x.innerText.trim()).join(' | ');
    const links = [...tr.querySelectorAll('a')].map((a) => `${a.innerText.trim()}=${a.href}`).filter((h) => !h.endsWith('#'));
    return td + (links.length ? '  LINKS: ' + links.join(' ') : '');
  }));
  console.log(rows.filter((r) => r.trim()).join('\n'));
  console.log('ERR:', await p.locator('#errorMsg').innerText().catch(() => ''));
  await b.close();
})();
