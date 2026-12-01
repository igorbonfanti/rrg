// Prima lista dello STOXX Europe 600 con la funzione della pipeline (scripts/lib/members.js, loadSelectionList e nextList),
// in locale e senza scrivere data/. Confronta il risultato con la lista proposta della ricerca (risultati/sxxp_proposta_oggi.json)
// e con l'ultima lista buona (data/index_members/SXXP.json), e controlla su Yahoo (scripts/lib/yahoo.js) che tutti i simboli
// abbiano una chiusura recente. Il file di STOXX si legge dalla rete e non si salva.
//
// Uso (da ricerca/fonti-stoxx600/manuale/): node prima_lista.mjs [AAAA-MM-GG] > risultati/prima_lista.txt
// Scrive risultati/prima_lista.json (solo simboli, conteggi e la data della selection list).
import { readFileSync, writeFileSync } from 'node:fs';
import { loadSelectionList, nextList, SOURCES } from '../../../scripts/lib/members.js';
import { fetchDaily, mapLimit } from '../../../scripts/lib/yahoo.js';

const ROOT = '../../..';
const today = process.argv[2] || new Date().toISOString().slice(0, 10);
const prev = JSON.parse(readFileSync(`${ROOT}/data/index_members/SXXP.json`, 'utf8'));
const proposta = JSON.parse(readFileSync('risultati/sxxp_proposta_oggi.json', 'utf8'));
const prop = Array.isArray(proposta) ? proposta : proposta.tickers;
const src = SOURCES.SXXP;
const exc = JSON.parse(readFileSync(`${ROOT}/config/${src.exc}`, 'utf8')).ric;
const DAY = 864e5;
const age = (d) => Math.round((Date.parse(today) - Date.parse(d)) / DAY);

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (sector-monitor data fetch)' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
const last = {};
async function lastClose(s) {
  if (s in last) return last[s];
  try { const r = await fetchDaily(s, { range: '1mo', raw: true }); last[s] = r.dates.length ? r.dates.at(-1) : null; } catch { last[s] = null; }
  return last[s];
}

const r = await loadSelectionList({ sym: src.sl, today, prev, exc, get, hasPrices: async (s) => { const d = await lastClose(s); return !!d && age(d) <= 10; }, expect: src.members });
console.log(`indirizzo: ${r.url}`);
console.log(`source: ${r.meta.source}; simboli: ${r.list.length}`);
for (const w of r.warnings) console.log(`avviso: ${w}`);
const n = nextList(r.list, prev, src, today, { index: 'SXXP' }, r.meta);
console.log(`controlli (checkList): ${n.problems.length ? n.problems.join('; ') : 'nessun problema'}`);
console.log(`contro data/index_members/SXXP.json (${prev.count}, asOf ${prev.asOf}): +${n.added.join(' +') || '—'} / -${n.removed.join(' -') || '—'}`);
const P = new Set(prop), L = new Set(r.list);
console.log(`contro risultati/sxxp_proposta_oggi.json (${prop.length}): solo nella pipeline ${r.list.filter((s) => !P.has(s)).join(' ') || '—'}; solo nella proposta ${prop.filter((s) => !L.has(s)).join(' ') || '—'}`);

// prezzi su Yahoo per tutti i simboli della lista nuova
await mapLimit(r.list, 4, (s) => lastClose(s), 100);
const by = {};
for (const s of r.list) { const d = last[s]; const k = d ? d : 'nessuna'; (by[k] = by[k] || []).push(s); }
console.log('ultima chiusura su Yahoo (data: simboli):');
for (const [d, ss] of Object.entries(by).sort()) console.log(`  ${d}: ${ss.length}${ss.length <= 10 ? ' (' + ss.join(' ') + ')' : ''}`);
const stale = r.list.filter((s) => !last[s] || age(last[s]) > 4);
console.log(`senza chiusura negli ultimi 4 giorni: ${stale.length ? stale.map((s) => `${s} (${last[s] || '—'})`).join(' ') : 'nessuno'}`);
writeFileSync('risultati/prima_lista.json', JSON.stringify({ today, slDate: r.meta.slDate, source: r.meta.source, count: r.list.length,
  added: n.added, removed: n.removed, stale, tickers: [...r.list].sort() }, null, 1) + '\n');
