// QA indipendente 1.14.0: Esc con il riquadro dei valori aperto (mouse fermo sul grafico), minigrafico del crack nella 1.14.0
// e grafico del dettaglio (#athChart) nella 1.14.0 e nella 1.13.1: il comportamento è lo stesso?
// Uso: NODE_PATH=$(npm root -g) node u8-esc.cjs
const { chromium } = require('playwright');
(async () => {
  const br = await chromium.launch();
  for (const [ver, base] of [['1.14.0', 'http://127.0.0.1:8841/'], ['1.13.1', 'http://127.0.0.1:8842/']]) {
    const cx = await br.newContext({ viewport: { width: 1440, height: 900 } });
    await cx.addInitScript(() => { localStorage.setItem('sm.introSeen', 'true'); });
    const p = await cx.newPage(); await p.goto(base + '#ath'); await p.waitForSelector('#athTable tr.athr'); await p.waitForTimeout(500);
    const t = async (svg, tip) => { await p.locator(svg).scrollIntoViewIfNeeded(); const b = await p.locator(svg).boundingBox(); await p.mouse.move(b.x + b.width * 0.4, b.y + b.height / 2); await p.waitForTimeout(100);
      const a = await p.evaluate((s) => !document.querySelector(s).hidden, tip); await p.keyboard.press('Escape'); await p.waitForTimeout(100); const z = await p.evaluate((s) => !document.querySelector(s).hidden, tip); return `aperto ${a}, dopo Esc ${z ? 'ancora aperto' : 'chiuso'}`; };
    if (ver === '1.14.0') console.log(`${ver} minigrafico del crack: ${await t('#crkChart', '#crkTip')}`);
    await p.locator('#athTable tr.athr').first().click(); await p.waitForTimeout(500);
    console.log(`${ver} grafico del dettaglio: ${await t('#athChart', '#athTip')}`);
    await cx.close();
  }
  await br.close();
})();
