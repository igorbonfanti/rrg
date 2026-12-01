// QA 1.14.0: casi limite di scripts/lib/crack.js e del calcolo in fetch_ath.js.
// Uso: node casi-limite.mjs <radice del worktree>
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = process.argv[2];
const { buildCrack, crackSeries } = await import(pathToFileURL(path.join(ROOT, 'scripts/lib/crack.js')));
const { decodeDates, deltaDecode } = await import(pathToFileURL(path.join(ROOT, 'js/indexdata.js')));
const days = (from, n, step = 1) => { const o = []; let t = Date.parse(from); while (o.length < n) { const d = new Date(t); if (step > 1 || (d.getUTCDay() % 6)) o.push(d.toISOString().slice(0, 10)); t += step * 864e5; } return o; };
const S = (dates, f) => ({ dates, close: dates.map(f) });
const D = days('2025-01-02', 500);
const base = { RB: S(D, () => 2.2), HO: S(D, () => 2.5), CL: S(D, () => 70) };
const out = [];
const run = (name, s, o, check) => {
  let c, err = null;
  try { c = buildCrack(s, o); } catch (e) { err = e.message; }
  const res = err ? { ERRORE: err } : { why: c.why, asOf: c.asOf, last: c.last, sessions: c.sessions, pct: c.pct, distPct: c.distPct, chg3m: c.chg3m, serie: c.series ? decodeDates(c.series.d0, c.series.gaps).length : null };
  const ok = check(c, err);
  out.push({ caso: name, esito: ok ? 'ok' : 'RILIEVO', ...res });
};
const ref = D.at(-1);
run('future che non risponde (HO null)', { ...base, HO: null }, { ref }, (c, e) => !e && c.last === null && /HO=F non arrivato/.test(c.why));
run('tutti e tre null', { RB: null, HO: null, CL: null }, { ref }, (c, e) => !e && c.last === null && /arrivati/.test(c.why));
run('serie vuota (RB)', { ...base, RB: { dates: [], close: [] } }, { ref }, (c, e) => !e && c.last === null);
run('oggetto senza dates (risposta strana)', { ...base, RB: {} }, { ref }, (c, e) => !e && c.last === null);
run('date non allineate (nessuna comune)', { ...base, RB: S(days('2020-01-02', 50), () => 2) }, { ref }, (c, e) => !e && c.last === null && /nessuna seduta/.test(c.why));
run('una sola seduta comune', { RB: S([ref], () => 2.2), HO: S([ref], () => 2.5), CL: S([ref], () => 70) }, { ref }, (c, e) => !e && c.sessions === 1 && c.chg3m === null && c.distPct === 0);
run('tutte chiusure null (RB)', { ...base, RB: S(D, () => null) }, { ref }, (c, e) => !e && c.last === null);
run('chiusure NaN/stringa', { ...base, RB: S(D, (d, i) => (i % 2 ? NaN : 2.2)) }, { ref }, (c, e) => !e && c.sessions === 250);
run('RB fermo 10 giorni prima (stale)', { ...base, RB: S(D.slice(0, -8), () => 2.2) }, { ref }, (c, e) => !e && c.last === null && /oltre 4 giorni/.test(c.why));
run('ultima seduta = ref − 4 giorni (limite)', base, { ref: new Date(Date.parse(ref) + 4 * 864e5).toISOString().slice(0, 10) }, (c, e) => !e && c.last !== null);
run('ref null (nessun riferimento)', base, { ref: null }, (c, e) => !e && c.last !== null);
run('tutti i prezzi <= 0 tranne uno', { ...base, CL: S(D, (d, i) => (i === D.length - 1 ? 70 : -1)) }, { ref }, (c, e) => !e && c.sessions === 1);
run('crack sempre negativo (max <= 0)', { ...base, CL: S(D, () => 200) }, { ref }, (c, e) => !e && c.distPct === null);
// buco > 35 giorni dentro gli ultimi 12 mesi: encodeDates rifiuta gli intervalli > 35 giorni
const Dg = D.filter((d) => d < '2026-03-01' || d > '2026-04-15');
run('buco di 46 giorni nelle sedute comuni (ultimo anno)', { ...base, HO: S(Dg, () => 2.5) }, { ref }, (c, e) => !e);
// date non ordinate in ingresso
run('date in ordine inverso in ingresso', { ...base, RB: { dates: [...D].reverse(), close: D.map(() => 2.2) } }, { ref }, (c, e) => !e && c.sessions === 500);
// seduta duplicata
run('data duplicata in RB', { ...base, RB: { dates: [...D, D.at(-1)], close: [...D.map(() => 2.2), 3] } }, { ref }, (c, e) => !e && c.sessions === 500);
console.table(out.map(({ caso, esito, ERRORE, why, last, sessions }) => ({ caso, esito, errore: ERRORE || '', why: why || '', last, sessions })));
console.log(JSON.stringify(out, null, 1));
