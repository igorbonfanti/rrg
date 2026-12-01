"""Lista finale dal file Xtrackers (abbinamento.json) e confronto con data/index_members/SXXP.json.

Uso: python3 -I confronto.py cache/abbinamento.json ../../data/index_members/SXXP.json cache/meta_finale.json risultati/confronto.json
Scrive la lista dei simboli Yahoo (senza doppioni: le azioni francesi con premio di fedeltà hanno un secondo ISIN) e il
confronto (in comune, solo nuova, solo vecchia), con i dati di Yahoo (ultimo prezzo e data) se meta_finale.json esiste.
"""
import json
import os
import sys

abb_p, old_p, meta_p, out_p = sys.argv[1:5]
abb = json.load(open(abb_p))
old = json.load(open(old_p))
meta = json.load(open(meta_p)) if os.path.exists(meta_p) else {}

lines = [a for a in abb if a['yahoo']]
excluded = [a for a in abb if not a['yahoo']]
new = sorted({a['yahoo'] for a in lines})
dups = {}
for a in lines:
    dups.setdefault(a['yahoo'], []).append(a['isin'])
dups = {k: v for k, v in dups.items() if len(v) > 1}

oldset, newset = set(old['tickers']), set(new)
res = {
    'righe_azioni_file': len(abb),
    'righe_escluse': [{'isin': a['isin'], 'name': a['name'], 'w': a['w']} for a in excluded],
    'simboli_doppi': dups,
    'n_lista_nuova': len(new),
    'n_lista_vecchia': len(old['tickers']),
    'in_comune': len(oldset & newset),
    'solo_nuova': sorted(newset - oldset),
    'solo_vecchia': sorted(oldset - newset),
    'lista_nuova': new,
}
if meta:
    stale = {s: meta[s] for s in new if s in meta and (meta[s].get('err') or (meta[s].get('lastDate') or '') < '2026-11-24')}
    res['yahoo_senza_dati_o_fermi'] = stale
    res['yahoo_controllati'] = sum(1 for s in new if s in meta)
json.dump(res, open(out_p, 'w'), ensure_ascii=False, indent=1)
for k, v in res.items():
    if k != 'lista_nuova':
        print(k, ':', v)
