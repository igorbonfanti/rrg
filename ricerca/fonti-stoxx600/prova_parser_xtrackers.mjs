// Prova (solo ricerca, non è codice dell'app): legge il file Xtrackers «Constituent_LU0328475792.xlsx» con il solo Node
// (node:zlib, senza dipendenze), come potrebbe fare un nuovo parser in scripts/lib/members.js, e applica la tabella
// ISIN → simbolo Yahoo. Serve a mostrare che il formato si legge senza librerie e a ricontare i numeri di confronto.py
// con un secondo programma indipendente (Python zipfile/xml contro Node zlib/regex).
// Uso: node prova_parser_xtrackers.mjs cache/dws/c_GBR.bin cache/abbinamento.json
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';

// file zip: directory centrale → contenuto dei file richiesti
function unzip(buf, wanted) {
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error('zip non valido');
  const n = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = {};
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nlen);
    if (wanted.some((w) => (w instanceof RegExp ? w.test(name) : w === name))) {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const data = buf.subarray(start, start + csize);
      out[name] = (method === 0 ? data : inflateRawSync(data)).toString('utf8');
    }
    p += 46 + nlen + xlen + clen;
  }
  return out;
}
// i tag possono avere un prefisso (x:row, x:c, x:v nel file Xtrackers): P = prefisso facoltativo
const P = '(?:\\w+:)?';
const rx = (src, fl = 'g') => new RegExp(src.replace(/<\//g, '<\\/' + P).replace(/<(?![\\/])/g, '<' + P), fl);
const unxml = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

export function parseXlsx(buf) {
  const f = unzip(buf, ['xl/sharedStrings.xml', /^xl\/worksheets\/sheet\d+\.xml$/]); // il foglio è sheet2.xml
  const sheet = Object.keys(f).filter((n) => n.startsWith('xl/worksheets/')).sort()[0];
  const shared = [...(f['xl/sharedStrings.xml'] || '').matchAll(rx('<si>([\\s\\S]*?)</si>'))].map((m) => unxml([...m[1].matchAll(rx('<t[^>]*>([\\s\\S]*?)</t>'))].map((x) => x[1]).join('')));
  const rows = [];
  for (const r of f[sheet].matchAll(rx('<row[^>]*>([\\s\\S]*?)</row>'))) {
    const row = [];
    for (const c of r[1].matchAll(rx('<c r="([A-Z]+)\\d+"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)'))) {
      const col = [...c[1]].reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      const t = (/t="(\w+)"/.exec(c[2]) || [])[1];
      const v = (rx('<v>([\\s\\S]*?)</v>', '').exec(c[3] || '') || [])[1];
      const is = (rx('<is>[\\s\\S]*?<t[^>]*>([\\s\\S]*?)</t>', '').exec(c[3] || '') || [])[1];
      row[col] = t === 's' ? shared[+v] : t === 'inlineStr' ? unxml(is || '') : v != null ? unxml(v) : '';
    }
    rows.push(Array.from(row, (x) => x ?? ''));
  }
  return rows;
}

const [file, mapFile] = process.argv.slice(2);
const rows = parseXlsx(readFileSync(file));
const h = rows.findIndex((r) => r.includes('ISIN'));
const H = rows[h], k = (n) => H.indexOf(n);
const eq = rows.slice(h + 1).filter((r) => r[k('Type of Security')] === 'Equities' || r[k('Type of Security')] === 'Aktien');
const map = Object.fromEntries(JSON.parse(readFileSync(mapFile, 'utf8')).map((a) => [a.isin, a.yahoo]));
const syms = new Set(), unknown = [], excluded = [];
for (const r of eq) {
  const isin = r[k('ISIN')];
  if (!(isin in map)) unknown.push(isin);
  else if (map[isin] == null) excluded.push(isin);
  else syms.add(map[isin]);
}
console.log(`righe ${rows.length}, azioni ${eq.length}, ISIN senza voce nella tabella ${unknown.length}, escluse ${excluded.length}, simboli unici ${syms.size}`);
const old = new Set(JSON.parse(readFileSync(new URL('../../data/index_members/SXXP.json', import.meta.url), 'utf8')).tickers);
console.log(`in comune con SXXP.json ${[...syms].filter((s) => old.has(s)).length}, solo nuova ${[...syms].filter((s) => !old.has(s)).join(' ')}, solo vecchia ${[...old].filter((s) => !syms.has(s)).join(' ')}`);
