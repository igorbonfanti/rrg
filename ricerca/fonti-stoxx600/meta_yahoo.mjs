// Nomi e borsa su Yahoo (meta dell'endpoint chart, come in scripts/lib/yahoo.js) per una lista di simboli.
// Uso: node meta_yahoo.mjs simboli.json uscita.json   (simboli.json = array di simboli Yahoo, o un file data/index_members)
// Salva {simbolo: {name, currency, exchange, last, lastDate, err}}: serve ad abbinare gli ISIN dell'ETF ai simboli Yahoo
// per nome e a controllare che i simboli abbiano prezzi recenti.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fetchChart } from '../../scripts/lib/yahoo.js';

const [inp, out] = process.argv.slice(2);
let syms = JSON.parse(readFileSync(inp, 'utf8'));
if (!Array.isArray(syms)) syms = syms.tickers;
const res = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : {};
const todo = syms.filter((s) => !res[s] || res[s].err);
let i = 0;
async function worker() {
  while (i < todo.length) {
    const s = todo[i++];
    try {
      const r = await fetchChart(s, { range: '1mo', raw: true });
      const m = r.meta || {};
      const ts = r.timestamp || [], c = (r.indicators.quote[0] || {}).close || [];
      let k = c.length - 1; while (k >= 0 && c[k] == null) k--;
      res[s] = { name: m.longName || m.shortName || '', short: m.shortName || '', currency: m.currency, exchange: m.fullExchangeName || m.exchangeName,
        last: k >= 0 ? c[k] : null, lastDate: k >= 0 ? new Date(ts[k] * 1000).toISOString().slice(0, 10) : null };
    } catch (e) { res[s] = { err: String(e.message || e) }; }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
writeFileSync(out, JSON.stringify(res, null, 1));
const bad = Object.entries(res).filter(([, v]) => v.err);
console.log(`simboli ${syms.length}, con errore ${bad.length}`, bad.slice(0, 20).map(([k, v]) => `${k}:${v.err}`).join(' '));
