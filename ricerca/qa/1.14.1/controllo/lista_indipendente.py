#!/usr/bin/env python3
"""Controllo QA 1.14.1: lista dello STOXX Europe 600 in simboli Yahoo costruita da zero, senza members.js
e senza config/sxxp_ric_yahoo.json.

Strada indipendente:
  1. membri = righe della selection list con `Index Membership` piena (csv di Python, separatore ';');
  2. per ogni membro, simboli candidati da una regola mia (suffisso di borsa, lettere minuscole della classe
     o del tipo di azione tolte o tradotte in -A/-B/A/B); se un candidato è nella lista di main
     (data/index_members/SXXP.json, fonte iShares, indipendente da STOXX) l'abbinamento è fatto;
  3. i membri rimasti si abbinano ai simboli rimasti di main della stessa borsa per somiglianza del nome
     (nome della selection list contro nome Yahoo), dal punteggio più alto, uno a uno;
  4. quello che resta ancora: candidati della regola provati direttamente su Yahoo.
Poi scarica da Yahoo (chart API) nome, valuta e ultima seduta di tutti i simboli abbinati, per il controllo
dei nomi (punteggio di somiglianza, rilettura a mano dei punteggi bassi e del campione).

Uso: python3 -I lista_indipendente.py <selection_list.csv> <SXXP_main.json> <cache_yahoo.json> <uscita.json>
Il CSV di STOXX va tenuto fuori dal repository (/tmp). L'uscita contiene RIC e nomi: va in /tmp, non nel repository.
"""
import csv, json, os, re, sys, time, unicodedata, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
from difflib import SequenceMatcher

sl_path, main_path, cache_path, out_path = sys.argv[1:5]

SUF = {'L': 'L', 'DE': 'DE', 'PA': 'PA', 'S': 'SW', 'ST': 'ST', 'MI': 'MI', 'AS': 'AS', 'MC': 'MC', 'CO': 'CO',
       'OL': 'OL', 'HE': 'HE', 'WA': 'WA', 'BR': 'BR', 'AT': 'AT', 'VI': 'VI', 'I': 'IR', 'LS': 'LS'}

rows = list(csv.DictReader(open(sl_path, encoding='utf-8-sig', newline=''), delimiter=';'))
members = [r for r in rows if (r.get('Index Membership') or '').strip()]
sl_date = rows[0]['Creation_Date']
main = json.load(open(main_path))['tickers']
main_set = set(main)

cache = json.load(open(cache_path)) if os.path.exists(cache_path) else {}
UA = {'User-Agent': 'Mozilla/5.0'}


def yahoo(sym):
    if sym in cache:
        return cache[sym]
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range=1mo&interval=1d'
    res = None
    for a in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=20) as f:
                j = json.load(f)
            r = j['chart']['result'][0]
            m = r['meta']
            ts = [t for t, c in zip(r.get('timestamp') or [], (r['indicators']['quote'][0].get('close') or [])) if c is not None]
            res = {'name': m.get('longName') or m.get('shortName') or '', 'short': m.get('shortName') or '',
                   'cur': m.get('currency'), 'exch': m.get('exchangeName'),
                   'last': time.strftime('%Y-%m-%d', time.gmtime(ts[-1])) if ts else None}
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                res = {'error': 404}
                break
            time.sleep(1 + a)
        except Exception:
            time.sleep(1 + a)
    cache[sym] = res or {'error': 'rete'}
    return cache[sym]


def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().upper()
    s = re.sub(r'[^A-Z0-9 ]', ' ', s)
    stop = {'PLC', 'AG', 'SA', 'SE', 'NV', 'AB', 'ASA', 'AS', 'OYJ', 'SPA', 'GROUP', 'GRP', 'HLDG', 'HOLDING', 'HOLDINGS',
            'THE', 'CO', 'CORP', 'LTD', 'PUBL', 'INC', 'ORD', 'N', 'REIT', 'BV', 'SER', 'CLASS', 'A', 'B', 'S', 'DE', 'ET',
            'COMPANY', 'INTERNATIONAL', 'INTL', 'PS', 'VZ', 'NAMEN', 'AKT', 'REG', 'REGISTERED'}
    return ' '.join(w for w in s.split() if w not in stop)


def sim(a, b):
    a, b = norm(a), norm(b)
    if not a or not b:
        return 0.0
    r = SequenceMatcher(None, a, b).ratio()
    # prefisso comune (nomi STOXX abbreviati: «ROCHE PS» / «Roche Holding AG»)
    wa, wb = a.split(), b.split()
    if wa and wb and (wa[0].startswith(wb[0]) or wb[0].startswith(wa[0])):
        r = max(r, 0.75)
    return round(r, 3)


def candidates(ric):
    m = re.match(r'^([A-Z0-9]+?)([a-z_]*)([A-Z0-9]*)\.([A-Z]+)$', ric)
    if not m or m.group(4) not in SUF:
        return []
    base, low, tail, ex = m.group(1), m.group(2), m.group(3), SUF[m.group(4)]
    out = []
    if not low:
        out.append(f'{base}{tail}.{ex}')
    else:
        L = low.replace('_', '').upper()
        out += [f'{base}-{L}.{ex}', f'{base}{L}.{ex}', f'{base}.{ex}', f'{base}-{L}{tail}.{ex}']
        if low == 'n':  # azioni nominative tedesche/svizzere: «n» si toglie
            out.insert(0, f'{base}.{ex}')
    seen = []
    for c in out:
        if c not in seen:
            seen.append(c)
    return seen


res = {}
used = set()
for r in members:
    for c in candidates(r['RIC']):
        if c in main_set and c not in used:
            res[r['RIC']] = {'y': c, 'how': 'regola+main'}
            used.add(c)
            break

left_m = [r for r in members if r['RIC'] not in res]
left_y = [s for s in main if s not in used]
with ThreadPoolExecutor(8) as ex:
    list(ex.map(yahoo, left_y))
pairs = []
for r in left_m:
    ex_suf = SUF.get(r['RIC'].split('.')[-1])
    for s in left_y:
        if s.rsplit('.', 1)[-1] != ex_suf:
            continue
        y = cache.get(s) or {}
        sc = max(sim(r['Instrument_Name'], y.get('name', '')), sim(r['Instrument_Name'], y.get('short', '')))
        pairs.append((sc, r['RIC'], s))
pairs.sort(reverse=True)
for sc, ric, s in pairs:
    if ric in res or s in used or sc < 0.45:
        continue
    res[ric] = {'y': s, 'how': f'nome+main ({sc})'}
    used.add(s)

# abbinamenti decisi a mano dal controllore (nome STOXX troppo corto per la somiglianza; nomi Yahoo riletti:
# Bayerische Motoren Werke AG ordinarie, International Consolidated Airlines Group, Warehouses De Pauw)
MANUALI = {'BMWG.DE': 'BMW.DE', 'ICAG.L': 'IAG.L', 'WDPP.BR': 'WDP.BR'}
for r in members:
    if r['RIC'] not in res and MANUALI.get(r['RIC']) in main_set and MANUALI[r['RIC']] not in used:
        res[r['RIC']] = {'y': MANUALI[r['RIC']], 'how': 'manuale+main'}
        used.add(MANUALI[r['RIC']])

for r in members:
    if r['RIC'] in res:
        continue
    for c in candidates(r['RIC']):
        y = yahoo(c)
        if y and y.get('last'):
            res[r['RIC']] = {'y': c, 'how': 'regola+yahoo'}
            break
    else:
        res[r['RIC']] = {'y': None, 'how': 'non abbinato'}

syms = [v['y'] for v in res.values() if v['y']]
with ThreadPoolExecutor(8) as ex:
    list(ex.map(yahoo, syms))
json.dump(cache, open(cache_path, 'w'), indent=0)

out = []
for r in members:
    v = res[r['RIC']]
    y = cache.get(v['y']) or {} if v['y'] else {}
    out.append({'ric': r['RIC'], 'nome_sl': r['Instrument_Name'], 'borsa': r['Exchange'], 'cur_sl': r['Currency'],
                'yahoo': v['y'], 'come': v['how'], 'nome_y': y.get('name'), 'short_y': y.get('short'),
                'cur_y': y.get('cur'), 'last_y': y.get('last'),
                'sim': max(sim(r['Instrument_Name'], y.get('name') or ''), sim(r['Instrument_Name'], y.get('short') or ''))})
dups = {s for s in syms if syms.count(s) > 1}
json.dump({'slDate': sl_date, 'members': len(members), 'mapped': len(syms), 'dups': sorted(dups),
           'main_unused': sorted(set(main) - set(syms)), 'rows': out}, open(out_path, 'w'), indent=1, ensure_ascii=False)
print(f'selection list {sl_date}: {len(members)} membri, {len(syms)} abbinati, doppi {sorted(dups)}')
print('come:', {k: sum(1 for o in out if o['come'].split(' ')[0] == k) for k in {o['come'].split(' ')[0] for o in out}})
print('simboli di main senza membro:', sorted(set(main) - set(syms)))
print('non abbinati:', [o['ric'] for o in out if not o['yahoo']])
