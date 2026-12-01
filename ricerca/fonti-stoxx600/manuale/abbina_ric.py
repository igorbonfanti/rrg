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


def score(r, s, v):
    ric, name = r['RIC'], r['Instrument_Name']
    n1 = norm(name)
    sc = 0.0
    for other in (v.get('name') or '', v.get('short') or ''):
        n2 = norm(other)
        sc = max(sc, SequenceMatcher(None, n1, n2).ratio())
        t1, t2 = set(n1.split()), set(n2.split())
        if t1 and t2 and (t1 <= t2 or t2 <= t1) and max(len(w) for w in t1 & t2 or {''}) >= 3:
            sc = max(sc, 0.9)  # tutte le parole di un nome stanno nell'altro
    if s == ric_to_yahoo_guess(ric):
        sc += 0.3
    if s.split('.')[-1] == SUF.get(ric.rpartition('.')[2]):
        sc += 0.05
    return sc


out, check, used = {}, [], set()
todo = []
for r in members:
    if r['RIC'] in manual:
        out[r['RIC']] = {'yahoo': manual[r['RIC']], 'come': 'manuale', 'nome_stoxx': r['Instrument_Name']}
        used.add(manual[r['RIC']])
    else:
        todo.append(r)
# abbinamento «avido» su tutte le coppie: prima le coppie col punteggio più alto, ogni simbolo una volta sola
pairs = sorted(((score(r, s, v), r['RIC'], s) for r in todo for s, v in cands.items() if s not in used), reverse=True)
byric = {r['RIC']: r for r in todo}
for sc, ric, s in pairs:
    if ric in out or s in used or sc < 0.5:
        continue
    out[ric] = {'yahoo': s, 'come': 'nome/codice', 'punteggio': round(sc, 3), 'nome_stoxx': byric[ric]['Instrument_Name'],
                'nome_yahoo': cands[s].get('name')}
    used.add(s)
    if sc < 0.95:
        check.append((round(sc, 3), ric, byric[ric]['Instrument_Name'], s, cands[s].get('name')))
for r in todo:
    if r['RIC'] not in out:
        out[r['RIC']] = {'yahoo': None, 'come': 'nessuno', 'nome_stoxx': r['Instrument_Name']}
        check.append((0, r['RIC'], r['Instrument_Name'], None, None))
out = {r['RIC']: out[r['RIC']] for r in members}
non_abbinati_app = sorted(set(meta) - {v['yahoo'] for v in out.values()})

ys = [v['yahoo'] for v in out.values() if v['yahoo']]
dup = sorted({y for y in ys if ys.count(y) > 1})
res = {'file': sl_path, 'membri_stoxx': len(members), 'abbinati': out, 'yahoo_doppi': dup,
       'da_controllare': sorted(check), 'simboli_app_senza_membro_stoxx': non_abbinati_app}
json.dump(res, open(out_path, 'w'), indent=1, ensure_ascii=False)
print('membri', len(members), 'simboli Yahoo distinti', len(set(ys)), 'doppi', dup)
print('simboli della lista app senza membro STOXX:', non_abbinati_app)
for c in sorted(check):
    print('  da controllare', c)
