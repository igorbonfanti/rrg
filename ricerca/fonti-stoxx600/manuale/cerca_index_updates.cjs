// Cerca nella pagina pubblica «Index updates» di STOXX, come farebbe una persona: scrive una parola nel campo
// di ricerca dell'archivio, preme SEARCH e legge la tabella che compare. Una ricerca per parola, con pause.
// Non chiama endpoint a mano: usa solo il modulo visibile della pagina (Playwright, browser vero).
// Uso: NODE_PATH=/opt/node-tools/node_modules node cerca_index_updates.cjs PAROLA [PAROLA ...] > risultati/index_updates_ricerche.txt
const { chromium } = require('playwright');
const URL = 'https://www.stoxx.com/web/stoxxcom/index-updates';
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const p = await (await b.newContext({ locale: 'en-GB' })).newPage();
  await p.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForTimeout(6000);
  for (const word of process.argv.slice(2)) {
    const box = p.locator('input[id$="_textSearch"]');
    await box.fill('');
    await box.fill(word);
    await p.locator('input[id$="_search"][value="SEARCH"]').click();
    await p.waitForTimeout(7000);
    // righe della tabella dei risultati dell'archivio (data, titolo, link se c'è)
    const rows = await p.evaluate(() => {
      const out = [];
      for (const tr of document.querySelectorAll('tr')) {
        const td = [...tr.querySelectorAll('td')].map((x) => x.innerText.trim());
        if (td.length >= 2 && /\d{4}/.test(td[0]) && td[1]) {
          const links = [...tr.querySelectorAll('a')].map((a) => a.href).filter((h) => h && !h.endsWith('#'));
          out.push(`${td[0]} | ${td[1]} | ${links.join(' ')}`);
        }
      }
      return out;
    });
    const err = await p.locator('#errorMessage').innerText().catch(() => '');
    console.log(`=== ${word} ${err ? '(errore: ' + err + ')' : ''}`);
    // le prime righe sono la tabella «Latest Update» (sempre uguale): si tengono solo quelle che contengono la parola
    const hit = [...new Set(rows)].filter((r) => r.toUpperCase().includes(word.toUpperCase()));
    console.log(hit.length ? hit.join('\n') : '(nessun risultato con la parola nel titolo)');
    await p.waitForTimeout(3000);
  }
  await b.close();
})();
