// Testo visibile di una pagina (anche se costruita da JavaScript), per leggere i termini d'uso.
// Uso: NODE_PATH=... node testo_pagina.cjs URL > testo.txt
const { chromium } = require('playwright');
(async () => {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const b = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
  const p = await (await b.newContext({ locale: 'en-GB' })).newPage();
  await p.goto(process.argv[2], { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => console.error('goto', e.message));
  await p.waitForTimeout(12000);
  console.log(await p.evaluate(() => document.body.innerText));
  await b.close();
})();
