"""Abbina i membri della «selection list» pubblica di STOXX (file slpublic_sxxp_AAAAMMGG.csv, codici RIC e nomi)
ai simboli Yahoo della lista dell'app (data/index_members/SXXP.json), per nome e per codice.

Uso (da ricerca/fonti-stoxx600/manuale/):
  python3 -I abbina_ric.py cache/sl/slpublic_sxxp_20261102.csv ../cache/meta_sxxp_attuale.json \
      abbinamenti_manuali.json risultati/abbinamento_20261102.json

- meta_sxxp_attuale.json: nome e valuta Yahoo dei 602 simboli di oggi (creato con ../meta_yahoo.mjs).
- abbinamenti_manuali.json: {RIC: simbolo Yahoo} decisi a mano (nome troppo diverso), con il motivo in nota.md.
Il programma non indovina: un RIC senza abbinamento sicuro finisce in «da_controllare».
"""
import csv, json, re, sys
from difflib import SequenceMatcher

sl_path, meta_path, man_path, out_path = sys.argv[1:5]
rows = list(csv.DictReader(open(sl_path, encoding='utf-8-sig'), delimiter=';'))
members = [r for r in rows if r['Index Membership']]
meta = json.load(open(meta_path))
manual = json.load(open(man_path))

# suffisso del RIC -> suffisso Yahoo
SUF = {'AS': 'AS', 'S': 'SW', 'L': 'L', 'DE': 'DE', 'PA': 'PA', 'ST': 'ST', 'MI': 'MI', 'MC': 'MC', 'CO': 'CO',
       'OL': 'OL', 'HE': 'HE', 'WA': 'WA', 'BR': 'BR', 'AT': 'AT', 'VI': 'VI', 'I': 'IR', 'LS': 'LS'}
STOP = set('''GROUP GRP HOLDING HOLDINGS HLDG HLDGS PLC AG SA NV N V ASA AB OYJ SPA S P A SE THE CO LTD LIMITED INTERNATIONAL INTL
 CORP CORPORATION COMPANY AND OF DE ET PUBL PUBLIC A B R N I K S AS SAB SCA BV KGAA ORD REG REGISTERED ACTIONS SHARES'''.split())


def norm(s):
    s = re.sub(r"[^A-Z0-9 ]", ' ', s.upper().replace('&', ' AND '))
    return ' '.join(w for w in s.split() if w not in STOP)


def ric_to_yahoo_guess(ric):
    root, _, suf = ric.rpartition('.')
    root = re.sub(r'^(.*?)([a-z])$', lambda m: m.group(1) + '-' + m.group(2).upper(), root)  # SKFb -> SKF-B
    return root.upper() + '.' + SUF.get(suf, suf)


cands = {s: v for s, v in meta.items() if not v.get('err')}
used, out, check = set(), {}, []
for r in members:
    ric, name = r['RIC'], r['Instrument_Name']
    if ric in manual:
        out[ric] = {'yahoo': manual[ric], 'come': 'manuale', 'nome_stoxx': name}
        used.add(manual[ric])
        continue
    guess = ric_to_yahoo_guess(ric)
    best, bs = None, 0.0
    for s, v in cands.items():
        n1, n2 = norm(name), norm(v.get('name') or '')
        n3 = norm(v.get('short') or '')
        sc = max(SequenceMatcher(None, n1, n2).ratio(), SequenceMatcher(None, n1, n3).ratio())
        if n1 and (n1 in n2 or n2 in n1) and min(len(n1), len(n2)) >= 3:
            sc = max(sc, 0.9)
        if s == guess:
            sc += 0.3
        if s.split('.')[-1] == SUF.get(ric.rpartition('.')[2]):
            sc += 0.05
        if sc > bs:
            best, bs = s, sc
    out[ric] = {'yahoo': best, 'come': 'nome/codice', 'punteggio': round(bs, 3), 'nome_stoxx': name,
                'nome_yahoo': cands[best].get('name') if best else None}
    if bs < 0.95:
        check.append((round(bs, 3), ric, name, best, cands[best].get('name') if best else None))

ys = [v['yahoo'] for v in out.values()]
dup = sorted({y for y in ys if ys.count(y) > 1})
res = {'file': sl_path, 'membri_stoxx': len(members), 'abbinati': out, 'yahoo_doppi': dup,
       'da_controllare': sorted(check)}
json.dump(res, open(out_path, 'w'), indent=1, ensure_ascii=False)
print('membri', len(members), 'simboli Yahoo distinti', len(set(ys)), 'doppi', dup)
for c in sorted(check):
    print('  da controllare', c)
