// QA 1.14.0: sostituisce fetch per provare fetch_ath.js end-to-end senza rete, con le risposte grezze salvate da una corsa
// vera (ATH_RAW_DIR) e un guasto scelto con QA_CASO:
//   rb404   RB=F risponde 404
//   hotimeout HO=F non risponde (errore di rete su tutti i tentativi)
//   buco    RB=F con le chiusure a null dal 2026-03-01 al 2026-04-15 (buco di 46 giorni nelle sedute comuni)
//   clnull  CL=F (riga del petrolio) non arriva
// Uso: QA_RAW=/cartella QA_CASO=rb404 node --import ./mock-yahoo.mjs scripts/fetch_ath.js
import fs from 'node:fs';
import path from 'node:path';
const RAW = process.env.QA_RAW, CASO = process.env.QA_CASO || '';
globalThis.fetch = async (url) => {
  const u = new URL(url);
  const sym = decodeURIComponent(u.pathname.split('/').pop());
  const hourly = u.searchParams.get('interval') === '60m';
  const f = path.join(RAW, `${hourly ? 'h' : 'd'}_${sym.replace(/[^A-Za-z0-9.-]/g, '_')}.json`);
  const resp = (status, body) => ({ status, ok: status < 400, json: async () => body });
  if (CASO === 'rb404' && sym === 'RB=F') return resp(404, {});
  if (CASO === 'hotimeout' && sym === 'HO=F') throw new TypeError('fetch failed (mock)');
  if (CASO === 'clnull' && sym === 'CL=F') return resp(404, {});
  if (!fs.existsSync(f)) return resp(404, {});
  const res = JSON.parse(fs.readFileSync(f, 'utf-8')).res;
  if (CASO === 'buco' && sym === 'RB=F') {
    const a = Date.parse('2026-03-01') / 1000, b = Date.parse('2026-04-16') / 1000;
    res.indicators.quote[0].close = res.indicators.quote[0].close.map((c, i) => (res.timestamp[i] >= a && res.timestamp[i] < b ? null : c));
  }
  return resp(200, { chart: { result: [res] } });
};
