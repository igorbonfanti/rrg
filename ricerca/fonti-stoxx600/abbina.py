"""Abbina le azioni del file Xtrackers (ISIN, nome, valuta) ai simboli Yahoo della lista attuale (data/index_members/SXXP.json)
per nome, con la valuta come vincolo. Stampa gli abbinamenti incerti e quelli mancanti.

Uso: python3 -I abbina.py righe_xtrackers.json meta_yahoo.json manuale.json uscita.json
  righe_xtrackers.json: righe del foglio (xlsx_rows.py)
  meta_yahoo.json: nomi Yahoo dei simboli attuali (meta_yahoo.mjs)
  manuale.json: {ISIN: simbolo Yahoo | null}, abbinamenti decisi a mano (dopo un controllo), hanno la precedenza
"""
import difflib
import json
import re
import sys

rows_p, meta_p, man_p, out_p = sys.argv[1:5]
rows = json.load(open(rows_p))
meta = json.load(open(meta_p))
try:
    manual = json.load(open(man_p))
except FileNotFoundError:
    manual = {}

hdr = next(i for i, r in enumerate(rows) if 'ISIN' in r)
H = rows[hdr]
col = {c: j for j, c in enumerate(H)}
eq = [dict(zip(H, r)) for r in rows[hdr + 1:] if len(r) > col['Type of Security'] and r[col['Type of Security']] == 'Equities']

# valuta del file → suffissi Yahoo possibili
CUR = {'GBP': {'.L'}, 'USD': {'.L'}, 'CHF': {'.SW'}, 'SEK': {'.ST'}, 'DKK': {'.CO'}, 'NOK': {'.OL'}, 'PLN': {'.WA'},
       'EUR': {'.PA', '.DE', '.MI', '.AS', '.MC', '.HE', '.BR', '.AT', '.VI', '.IR', '.LS', '.SW', '.L', '.OL', '.ST', '.CO'}}
STOP = {'PLC', 'AG', 'SA', 'NV', 'SE', 'AB', 'ASA', 'OYJ', 'SPA', 'S', 'P', 'A', 'B', 'N', 'CLASS', 'SER', 'SERIES', 'THE', 'HOLDING',
        'HOLDINGS', 'HLDG', 'HLDGS', 'GROUP', 'GRP', 'CO', 'CORP', 'LTD', 'LIMITED', 'INC', 'NAMEN', 'REG', 'ORD', 'AKT', 'AS', 'SCA',
        'SAB', 'KGAA', 'CIE', 'DE', 'ET', 'AND', 'OF', 'BV', 'PREF', 'VZ', 'PF', 'NPV', 'SHS', 'INH', 'BR', 'PARTS', 'PS', 'PAR', 'SOCIETE',
        'ANONIME', 'COMPANY', 'INTERNATIONAL', 'INTL', 'PLC.', 'SPA.', 'EUR', 'GBP', 'BHD', 'SOCIMI', 'REIT', 'AKTIENGESELLSCHAFT'}


def norm(s):
    s = s.upper().replace('&', ' AND ').replace("'", '')
    s = re.sub(r'[^A-Z0-9ÄÖÜÅÆØÉÈ ]', ' ', s)
    toks = [t for t in s.split() if t not in STOP and not re.fullmatch(r'\d{4}', t)]
    return ' '.join(toks)


def sim(a, b):
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    ta, tb = set(a.split()), set(b.split())
    jac = len(ta & tb) / len(ta | tb)
    r = difflib.SequenceMatcher(None, a, b).ratio()
    pre = 1.0 if (a.startswith(b) or b.startswith(a)) and min(len(a), len(b)) >= 4 else 0.0
    return max(jac, r, pre * 0.95)


cands = []
for e in eq:
    isin, name, cur = e['ISIN'], e['Name'], e['Currency']
    for s, m in meta.items():
        if m.get('err'):
            continue
        suf = '.' + s.split('.')[-1]
        if suf not in CUR.get(cur, set()):
            continue
        sc = max(sim(name, m.get('name', '')), sim(name, m.get('short', '')))
        if sc >= 0.5:
            cands.append((sc, isin, s))

cands.sort(reverse=True)
by_isin, by_sym = {}, {}
for isin, s in manual.items():
    by_isin[isin] = (s, 1.0, 'manuale')
    if s:
        by_sym[s] = isin
for sc, isin, s in cands:
    if isin in by_isin or s in by_sym:
        continue
    if sc < 0.62:
        continue
    by_isin[isin] = (s, sc, 'nome')
    by_sym[s] = isin

out = []
for e in eq:
    s, sc, how = by_isin.get(e['ISIN'], (None, 0, ''))
    ym = meta.get(s, {}) if s else {}
    out.append({'isin': e['ISIN'], 'name': e['Name'], 'cur': e['Currency'], 'country': e['Country'], 'exch': e['Exchange'],
                'w': e['Weighting'], 'yahoo': s, 'score': round(sc, 2), 'how': how, 'yname': ym.get('name')})
json.dump(out, open(out_p, 'w'), ensure_ascii=False, indent=1)

print('azioni nel file:', len(eq), '| abbinate:', sum(1 for o in out if o['yahoo']), '| senza simbolo:', sum(1 for o in out if not o['yahoo']))
print('\n-- abbinamenti incerti (punteggio < 0.8):')
for o in sorted(out, key=lambda o: o['score']):
    if o['yahoo'] and o['how'] == 'nome' and o['score'] < 0.8:
        print(f"  {o['score']:.2f} {o['isin']} {o['name']!r} -> {o['yahoo']} {o['yname']!r}")
print('\n-- ISIN senza simbolo:')
for o in out:
    if not o['yahoo']:
        print(f"  {o['isin']} {o['name']!r} {o['cur']} {o['country']} {o['exch']} w={o['w']}")
print('\n-- simboli attuali non abbinati:')
used = {o['yahoo'] for o in out if o['yahoo']}
for s, m in sorted(meta.items()):
    if s not in used:
        print(f"  {s} {m.get('name')!r} {m.get('currency')} {m.get('err', '')}")
