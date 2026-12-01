// Scrive config/sxxp_ric_yahoo.json, la tabella delle eccezioni RIC → simbolo Yahoo dello STOXX Europe 600 usata dalla
// pipeline (scripts/lib/members.js, ricToYahoo), da un abbinamento verificato a mano (abbina_ric.py, che contiene già
// abbinamenti_manuali.json). Nella tabella vanno solo i RIC per cui la regola (suffisso tradotto, minuscola della classe →
// trattino) non dà il simbolo giusto: niente nomi né altri dati di STOXX. Le righe già nella tabella restano (una riga
// diversa da quella dell'abbinamento si segnala e non si cambia).
//
// Uso (da ricerca/fonti-stoxx600/manuale/):
//   node tabella_eccezioni.mjs risultati/abbinamento_AAAAMMGG.json ../../../config/sxxp_ric_yahoo.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { ricToYahoo } from '../../../scripts/lib/members.js';

const [inp, out] = process.argv.slice(2);
const ab = JSON.parse(readFileSync(inp, 'utf8')).abbinati;
const old = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : { ric: {} };
const table = { ...old.ric };
let rule = 0, added = 0, none = [];
for (const [ric, v] of Object.entries(ab)) {
  if (!v.yahoo) { none.push(ric); continue; }
  if (ricToYahoo({ ric }) === v.yahoo) { rule++; continue; }
  if (table[ric] && table[ric] !== v.yahoo) { console.log(`diverso, lasciato: ${ric} tabella ${table[ric]} abbinamento ${v.yahoo}`); continue; }
  if (!table[ric]) added++;
  table[ric] = v.yahoo;
}
const sorted = Object.fromEntries(Object.entries(table).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
const res = {
  nota: 'Eccezioni RIC → simbolo Yahoo per i membri dello STOXX Europe 600 (selection list pubblica di STOXX): solo i codici per cui la regola di scripts/lib/members.js (ricToYahoo) non dà il simbolo giusto. Procedura in docs/sviluppo.md e ricerca/fonti-stoxx600/manuale/nota.md.',
  ric: sorted,
};
writeFileSync(out, JSON.stringify(res, null, 1) + '\n');
console.log(`membri ${Object.keys(ab).length}: con la regola ${rule}, in tabella ${Object.keys(sorted).length} (nuovi ${added}), senza simbolo ${none.length}${none.length ? ': ' + none.join(' ') : ''}`);
