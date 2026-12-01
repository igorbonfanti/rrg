// Controllo QA 1.14.1: come sarebbero andati i cambi di mese passati con la pipeline della 1.14.1.
// Per ogni coppia di selection list (A → B, mesi consecutivi o a cavallo di una revisione trimestrale):
//   - tabella delle eccezioni «come sarebbe stata» al mese A = config/sxxp_ric_yahoo.json ristretta ai RIC membri di A;
//   - lista di prima = loadSelectionList su A (hasPrices sempre vero);
//   - lista nuova = loadSelectionList su B con la tabella di A e hasPrices VERO su Yahoo (chart, oggi).
// Conta i membri nuovi di B e quanti la pipeline non converte (avviso; oltre 5 la lista del mese si scarta).
// I file di STOXX si leggono da /tmp (non sono nel repository).
// Uso: node simula_revisioni.mjs <worktree> <cartella dei csv in /tmp> AAAAMMGG:AAAAMMGG ...
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [wt, dir, ...pairs] = process.argv.slice(2);
const M = await import(pathToFileURL(path.join(wt, 'scripts/lib/members.js')));
const { fetchDaily } = await import(pathToFileURL(path.join(wt, 'scripts/lib/yahoo.js')));
const EXC = JSON.parse(fs.readFileSync(path.join(wt, 'config/sxxp_ric_yahoo.json'), 'utf8')).ric;
const read = (d) => fs.readFileSync(path.join(dir, `sl_${d}.csv`), 'utf8');
const px = {};
async function hasPrices(s) {
  if (s in px) return px[s];
  try { const r = await fetchDaily(s, { range: '1mo', raw: true }); px[s] = !!(r.dates.length && r.dates.at(-1) >= '2026-11-20'); } catch { px[s] = false; }
  return px[s];
}
const iso = (d) => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`;
const nov = new Set(M.parseSelectionList(read('20261102')).members.map((m) => m.ric));
for (const p of pairs) {
  const [a, b] = p.split(':');
  const slA = M.parseSelectionList(read(a)), slB = M.parseSelectionList(read(b));
  const ricA = new Set(slA.members.map((m) => m.ric));
  const excA = Object.fromEntries(Object.entries(EXC).filter(([k]) => ricA.has(k)));
  const files = (t) => async (u) => { if (u.endsWith(`_${t}.csv`)) return t === a ? read(a) : read(b); throw new Error('HTTP 404'); };
  const prevA = await M.loadSelectionList({ sym: 'sxxp', today: iso(a), prev: null, exc: excA, get: files(a), hasPrices: async () => true }).catch((e) => ({ err: e.message }));
  const listA = prevA.list || M.slSymbols(slA, excA).list;
  const entr = slB.members.filter((m) => !ricA.has(m.ric));
  let res, err = null;
  try { res = await M.loadSelectionList({ sym: 'sxxp', today: iso(b), prev: { tickers: listA }, exc: excA, get: files(b), hasPrices }); } catch (e) { err = e.message; }
  console.log(`\n${a} → ${b}: membri nuovi ${entr.length}; ancora membri al 02/11/2026: ${entr.filter((m) => nov.has(m.ric)).length}`);
  for (const m of entr) {
    const rule = M.ricToYahoo(m, excA), right = EXC[m.ric] || (nov.has(m.ric) ? M.ricToYahoo(m, {}) : '?');
    console.log(`   ${m.ric.padEnd(12)} regola → ${String(rule).padEnd(12)} giusto (tabella 1.14.1) ${right.padEnd(12)} ${rule === right ? 'ok' : rule && right === '?' ? (px[rule] ? 'con prezzi oggi' : 'senza prezzi oggi (forse uscito dalla borsa)') : 'SBAGLIATO/non convertito'}`);
  }
  console.log(`   esito pipeline: ${err ? 'LISTA SCARTATA, resta quella di prima: ' + err.slice(0, 300) : `${res.list.length} simboli, avvisi: ${res.warnings.join(' | ').slice(0, 300) || '—'}`}`);
}
