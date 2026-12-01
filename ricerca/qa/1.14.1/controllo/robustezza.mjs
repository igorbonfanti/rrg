// Controllo QA 1.14.1: robustezza del passo degli indici per lo STOXX Europe 600 (kind 'stoxx-sl').
// Chiama loadMembers('SXXP', oggi) di scripts/fetch_indices.js con un fetch finto (globalThis.fetch sostituito):
// nessuna richiesta vera, nessun file scritto (loadMembers restituisce solo `write`, non scrive).
// La selection list vera serve come base dei casi: si legge da un file locale fuori dal repository.
//
// Uso: node robustezza.mjs <cartella del worktree> <selection_list.csv in /tmp>
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [wt, slFile] = process.argv.slice(2);
const SL = fs.readFileSync(slFile, 'utf8');
const prev = JSON.parse(fs.readFileSync(path.join(wt, 'data/index_members/SXXP.json'), 'utf8'));
const { loadMembers } = await import(pathToFileURL(path.join(wt, 'scripts/fetch_indices.js')));
const { slCandidates, SOURCES } = await import(pathToFileURL(path.join(wt, 'scripts/lib/members.js')));

// scenario: { files: {url-regexp → testo | function}, yahoo: (simbolo) → true (prezzi recenti) | false }
let calls;
function install({ stoxx, yahoo }) {
  calls = { stoxx: [], yahoo: [] };
  globalThis.fetch = async (url) => {
    url = String(url);
    if (url.includes('stoxx.com')) {
      calls.stoxx.push(url);
      const body = stoxx(url);
      if (body == null) return new Response('<html>Not found</html>', { status: 404, headers: { 'content-type': 'text/html' } });
      if (body instanceof Error) throw body;
      return new Response(body, { status: 200, headers: { 'content-type': 'text/csv' } });
    }
    if (url.includes('finance.yahoo.com')) {
      const s = decodeURIComponent(url.split('/chart/')[1].split('?')[0]);
      calls.yahoo.push(s);
      if (!yahoo(s)) return new Response(JSON.stringify({ chart: { result: null, error: { code: 'Not Found' } } }), { status: 404 });
      const t = Math.floor(Date.parse('2026-11-30T16:00:00Z') / 1000);
      return new Response(JSON.stringify({ chart: { result: [{ meta: { symbol: s }, timestamp: [t - 86400, t], indicators: { quote: [{ close: [1, 1], open: [1, 1], high: [1, 1], low: [1, 1], volume: [1, 1] }], adjclose: [{ adjclose: [1, 1] }] } }] } }), { status: 200 });
    }
    throw new Error('rete non prevista: ' + url);
  };
}

const NOV = /November\/slpublic_sxxp_20261102\.csv$/;
const onlyNov = (body) => (u) => (NOV.test(u) ? body : null);
const allYes = () => true;
const lines = SL.split(/\r?\n/);
const head = lines[0].split(';');
const iRic = head.indexOf('RIC'), iMem = head.indexOf('Index Membership');
const memberIdx = lines.map((l, i) => (i && l.split(';')[iMem] ? i : -1)).filter((i) => i > 0);
const editRic = (n, f) => {
  const L = [...lines];
  for (const i of memberIdx.slice(0, n)) { const c = L[i].split(';'); c[iRic] = f(c[iRic], i); L[i] = c.join(';'); }
  return L.join('\r\n');
};

const results = [];
async function run(name, scen, today = '2026-12-01', expect = {}) {
  install(scen);
  const log = [];
  const orig = console.log;
  console.log = (...a) => log.push(a.join(' '));
  let r, err = null;
  try { r = await loadMembers('SXXP', today); } catch (e) { err = e.message; }
  console.log = orig;
  const w = r && r.write ? r.write[1] : null;
  const same = r && JSON.stringify([...r.tickers].sort()) === JSON.stringify([...prev.tickers].sort());
  const warn = log.filter((l) => l.startsWith('::warning::'));
  const row = { name, today, err, kept: !!same, written: !!w, count: r ? r.tickers.length : null, slDate: w && w.slDate, stoxxReq: calls.stoxx.length, yahooReq: calls.yahoo.length, warnings: warn, log: log.filter((l) => !l.startsWith('::warning::')) };
  const fails = [];
  for (const [k, v] of Object.entries(expect)) if (JSON.stringify(row[k]) !== JSON.stringify(v)) fails.push(`${k}: atteso ${JSON.stringify(v)}, avuto ${JSON.stringify(row[k])}`);
  row.esito = fails.length ? 'FALLITO: ' + fails.join('; ') : 'ok';
  results.push(row);
  process.stdout.write(`\n## ${name} (oggi ${today})\n esito: ${row.esito}\n errore: ${err || '—'} | lista tenuta: ${row.kept} | scritta: ${row.written} | simboli: ${row.count} | slDate: ${row.slDate || '—'} | richieste STOXX ${row.stoxxReq}, Yahoo ${row.yahooReq}\n`);
  for (const l of [...warn, ...row.log]) process.stdout.write('   ' + l.slice(0, 400) + '\n');
  return row;
}

// 0. normale: selection list del 02/11, 600 simboli (−IVG.MI −KESK0BU0.HE)
await run('caso normale (file di novembre)', { stoxx: onlyNov(SL), yahoo: allYes }, '2026-12-01', { err: null, written: true, count: 600, slDate: '2026-11-02', stoxxReq: 6 });
// 1. 404 su tutti i giorni
await run('404 su tutti gli indirizzi', { stoxx: () => null, yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
await run('404 su tutti gli indirizzi, giorno 15', { stoxx: () => null, yahoo: allYes }, '2026-12-15', { err: null, kept: true, written: false, stoxxReq: 10 });
// 1b. errore di rete (fetch rifiuta)
await run('errore di rete su STOXX', { stoxx: () => new TypeError('fetch failed'), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
// 1c. pagina HTML con 200
await run('pagina HTML con stato 200', { stoxx: () => '<!doctype html><html><body>Login</body></html>', yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
// 2. colonne cambiate
await run('colonna Index Membership rinominata', { stoxx: onlyNov(SL.replace('Index Membership', 'Membership')), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
await run('colonna RIC rinominata', { stoxx: onlyNov(SL.replace(';RIC;', ';Reuters Code;')), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
await run('separatore virgola invece di punto e virgola', { stoxx: onlyNov(SL.replace(/;/g, ',')), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
{ // colonne riordinate (RIC e Index Membership spostate): deve leggere per nome
  const order = [...head.keys()].reverse();
  const re = lines.filter((l) => l).map((l) => { const c = l.split(';'); return order.map((i) => c[i]).join(';'); }).join('\r\n');
  await run('colonne in ordine inverso', { stoxx: onlyNov(re), yahoo: allYes }, '2026-12-01', { err: null, written: true, count: 600 });
}
{ // campi tra virgolette (stesso contenuto): il RIC e la classe restano con le virgolette?
  const q = lines.map((l) => (l ? l.split(';').map((x) => `"${x}"`).join(';') : l)).join('\r\n');
  await run('tutti i campi tra virgolette', { stoxx: onlyNov(q), yahoo: allYes }, '2026-12-01', {});
}
{ // un nome con ';' tra virgolette in un membro: colonne spostate di una
  const L = [...lines];
  const i = memberIdx[10]; const c = L[i].split(';'); const iName = head.indexOf('Instrument_Name'); c[iName] = `"${c[iName]}; CLASS A"`; L[i] = c.join(';');
  await run('nome con punto e virgola tra virgolette (un membro)', { stoxx: onlyNov(L.join('\r\n')), yahoo: allYes }, '2026-12-01', {});
}
{ // righe strane: vuote, troncata, riga di totale, spazi
  const L = [...lines];
  L.splice(5, 0, '', ';;;;', 'Totale;600');
  L[memberIdx[3]] = L[memberIdx[3]].split(';').slice(0, iRic + 1).join(';'); // membro troncato prima della colonna membership
  await run('righe vuote, riga di totale, membro troncato', { stoxx: onlyNov(L.join('\r\n')), yahoo: allYes }, '2026-12-01', { err: null });
}
{ // file troncato a metà (download interrotto): 300 membri
  const L = lines.slice(0, memberIdx[299] + 1).join('\r\n');
  await run('file troncato (300 membri)', { stoxx: onlyNov(L), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
}
// 3. membri non convertibili
await run('5 membri con borsa sconosciuta', { stoxx: onlyNov(editRic(5, (r) => r.replace(/\.[A-Z]+$/, '.XX'))), yahoo: allYes }, '2026-12-01', { err: null, written: true, count: 595 });
await run('6 membri con borsa sconosciuta', { stoxx: onlyNov(editRic(6, (r) => r.replace(/\.[A-Z]+$/, '.XX'))), yahoo: allYes }, '2026-12-01', { err: null, kept: true, written: false });
// 4. simbolo nuovo senza prezzi
await run('1 simbolo nuovo senza prezzi su Yahoo', { stoxx: onlyNov(editRic(1, () => 'QQNEWb.ST')), yahoo: (s) => s !== 'QQNEW-B.ST' }, '2026-12-01', { err: null, written: true, count: 599, yahooReq: 1 });
await run('6 simboli nuovi senza prezzi su Yahoo', { stoxx: onlyNov(editRic(6, (r, i) => `QQ${i}.L`)), yahoo: (s) => !s.startsWith('QQ') }, '2026-12-01', { err: null, kept: true, written: false });
await run('3 simboli nuovi con prezzi', { stoxx: onlyNov(editRic(3, (r, i) => `QQ${i}.L`)), yahoo: allYes }, '2026-12-01', { err: null, written: true, count: 600 });
// 4b. Yahoo giù del tutto (errore di rete) mentre entrano 3 simboli nuovi
await run('Yahoo non risponde, 3 simboli nuovi', { stoxx: onlyNov(editRic(3, (r, i) => `QQ${i}.L`)), yahoo: () => false }, '2026-12-01', { err: null, written: true, count: 597 });
// 5. mese a cavallo
const decUrl = (d) => new RegExp(`December/slpublic_sxxp_202612${d}\\.csv$`);
const dec = SL.replace(/20261102;/g, '20261201;');
const novDec = (u) => (decUrl('01').test(u) ? dec : NOV.test(u) ? SL : null);
await run('1 dicembre, file di dicembre già uscito', { stoxx: novDec, yahoo: allYes }, '2026-12-01', { written: true, slDate: '2026-12-01', stoxxReq: 1 });
await run('7 dicembre (lunedì), file del 01/12', { stoxx: novDec, yahoo: allYes }, '2026-12-07', { written: true, slDate: '2026-12-01', stoxxReq: 5 });
await run('8 dicembre, file del 01/12', { stoxx: novDec, yahoo: allYes }, '2026-12-08', { written: true, slDate: '2026-12-01', stoxxReq: 5 });
await run('31 dicembre, file del 01/12', { stoxx: novDec, yahoo: allYes }, '2026-12-31', { written: true, slDate: '2026-12-01', stoxxReq: 5 });
// gennaio 2027: 01/01 festivo, primo giorno di borsa venerdì 01? (01/01/2027 è venerdì) → file atteso lunedì 04/01
const jan = SL.replace(/20261102;/g, '20270104;');
const janF = (u) => (/2027\/January\/slpublic_sxxp_20270104\.csv$/.test(u) ? jan : decUrl('01').test(u) ? dec : null);
await run('sabato 02/01/2027, file di gennaio non ancora uscito', { stoxx: janF, yahoo: allYes }, '2027-01-02', { written: true, slDate: '2026-12-01' });
await run('domenica 03/01/2027', { stoxx: janF, yahoo: allYes }, '2027-01-03', { written: true, slDate: '2026-12-01' });
await run('lunedì 04/01/2027, file di gennaio uscito', { stoxx: janF, yahoo: allYes }, '2027-01-04', { written: true, slDate: '2027-01-04', stoxxReq: 1 });
// file del mese nuovo pubblicato con un giorno oltre il 7 (ritardo): resta quello del mese prima
const late = (u) => (/December\/slpublic_sxxp_20261209\.csv$/.test(u) ? dec : NOV.test(u) ? SL : null);
await run('file di dicembre uscito il 09/12 (oltre il giorno 7)', { stoxx: late, yahoo: allYes }, '2026-12-10', { err: null });
// 6. file del mese nuovo illeggibile ma quello vecchio sì: si torna al vecchio senza dirlo?
const brokenDec = (u) => (decUrl('01').test(u) ? dec.replace('Index Membership', 'Membership') : NOV.test(u) ? SL : null);
await run('file di dicembre con colonne cambiate, novembre leggibile', { stoxx: brokenDec, yahoo: allYes }, '2026-12-02', {});

// candidati e richieste
process.stdout.write('\n## Indirizzi candidati (slCandidates)\n');
for (const d of ['2026-12-01', '2026-12-05', '2026-12-06', '2026-12-15', '2027-01-02', '2027-01-04', '2027-03-01', '2028-03-01']) {
  const c = slCandidates(SOURCES.SXXP.sl, d);
  process.stdout.write(` ${d}: ${c.length} indirizzi: ${c.map((x) => x.date).join(' ')}\n`);
}
fs.writeFileSync(process.env.OUT || '/tmp/qa141-dl/robustezza.json', JSON.stringify(results, null, 1));
const bad = results.filter((r) => r.esito !== 'ok');
process.stdout.write(`\nscenari: ${results.length}, con esito diverso dall'atteso: ${bad.length}${bad.length ? ' (' + bad.map((r) => r.name).join('; ') + ')' : ''}\n`);

// 7. un nome con ';' tra virgolette in un NON membro: le colonne si spostano e il non membro diventa membro?
{
  const L = [...lines];
  const nonMem = L.map((l, i) => (i && l && !l.split(';')[iMem] ? i : -1)).filter((i) => i > 0)[0];
  const iName = head.indexOf('Instrument_Name');
  const c = L[nonMem].split(';'); const ricNM = c[iRic]; c[iName] = `"${c[iName]}; CLASS A"`; L[nonMem] = c.join(';');
  const r = await run('nome con punto e virgola tra virgolette (un NON membro)', { stoxx: onlyNov(L.join('\r\n')), yahoo: allYes }, '2026-12-01', { err: null, count: 600 });
  process.stdout.write(`   (non membro modificato: ${ricNM})\n`);
  fs.writeFileSync(process.env.OUT || '/tmp/qa141-dl/robustezza.json', JSON.stringify(results, null, 1));
}

// 8. mese di revisione: la selection list del primo giorno del mese ha la colonna Index Membership vuota (così nei file
// del 01/12/2025, 02/03, 01/06 e 01/09/2026). Atteso dal codice: il file si salta e si usa quello del mese prima, senza avviso.
{
  const empty = dec.split(/\r?\n/).map((l, i) => { if (!i || !l) return l; const c = l.split(';'); c[iMem] = ''; return c.join(';'); }).join('\r\n');
  const f = (u) => (decUrl('01').test(u) ? empty : NOV.test(u) ? SL : null);
  for (const d of ['2026-12-02', '2026-12-21', '2026-12-31']) await run(`mese di revisione: file del 01/12 senza membri (oggi ${d})`, { stoxx: f, yahoo: allYes }, d, { err: null, slDate: '2026-11-02' });
  fs.writeFileSync(process.env.OUT || '/tmp/qa141-dl/robustezza.json', JSON.stringify(results, null, 1));
}
