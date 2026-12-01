#!/usr/bin/env python3
"""
verifica_app.py — verifica dei dati del crack spread della 1.14.0 (vista 0), scritta da capo in Python, senza il codice
dell'app (scripts/lib/crack.js).

1. Ricalcola il crack 3-2-1 dei future dalle risposte grezze di Yahoo che la pipeline ha usato (salvate con
   ATH_RAW_DIR=ricerca/crack-spread/cache/app node scripts/fetch_ath.js) e confronta ogni campo dell'oggetto `crack` di
   data/ath.json, valore per valore anche la serie dell'ultimo anno.
2. Confronta il crack dei future con quello spot EIA della ricerca (cache/fred_DGASNYH.csv, fred_DHOILNYH.csv,
   fred_DCOILWTICO.csv; node ricerca/crack-spread/script/scarica.mjs): scarto medio futuro − spot, deviazione, correlazione
   dei livelli e delle variazioni a 3 mesi, per tratti come risultati.json («future») più l'ultimo anno.

Uso (dalla radice): python3 -I ricerca/crack-spread/script/verifica_app.py  → ricerca/crack-spread/verifica_app.json
"""
import csv, json, math, os, statistics, sys
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
CACHE = os.path.join(ROOT, 'ricerca', 'crack-spread', 'cache')
ath = json.load(open(os.path.join(ROOT, 'data', 'ath.json')))
app = ath['crack']
ASOF = app['asOf']


def yahoo(sym):
    raw = json.load(open(os.path.join(CACHE, 'app', f"d_{sym.replace('=', '_')}.json")))['res']
    tz = ZoneInfo(raw['meta']['exchangeTimezoneName'])
    out = {}
    for t, c in zip(raw['timestamp'], raw['indicators']['quote'][0]['close']):
        if c is None:
            continue
        d = datetime.fromtimestamp(t, tz).date().isoformat()
        if d <= ASOF:  # barre fino all'ultima seduta del file (la barra in corso la pipeline la scarta)
            out[d] = c  # data doppia: vale l'ultima
    return out


RB, HO, CL = yahoo('RB=F'), yahoo('HO=F'), yahoo('CL=F')
alld = sorted(set(RB) | set(HO) | set(CL))
first = next(d for d in alld if d in RB and d in HO and d in CL)
fut, miss, nonpos = {}, {'RB=F': 0, 'HO=F': 0, 'CL=F': 0}, []
for d in alld:
    if d < first:
        continue
    have = {'RB=F': RB.get(d), 'HO=F': HO.get(d), 'CL=F': CL.get(d)}
    if any(v is None for v in have.values()):
        for k, v in have.items():
            miss[k] += v is None
        continue
    if min(have.values()) <= 0:
        nonpos.append(d)
        continue
    fut[d] = 42 / 3 * (2 * have['RB=F'] + have['HO=F']) - have['CL=F']

D = sorted(fut)
V = [fut[d] for d in D]
last = V[-1]
pct = 100 * (sum(v < last for v in V) + sum(v == last for v in V) / 2) / len(V)
lo = (date.fromisoformat(ASOF) - timedelta(days=365)).isoformat()
win = [d for d in D if d > lo]
mxd = max(win, key=lambda d: (fut[d], -D.index(d)))  # primo massimo, come il ciclo della pipeline
t91 = (date.fromisoformat(ASOF) - timedelta(days=91)).isoformat()
j = max(d for d in D if d <= t91)
ok3 = (date.fromisoformat(ASOF) - date.fromisoformat(j)).days <= 122
mine = {
    'asOf': D[-1], 'last': round(last, 2), 'from': D[0], 'sessions': len(D), 'pct': round(pct, 1),
    'max12': round(fut[mxd], 2), 'max12Date': mxd, 'distPct': round((last / fut[mxd] - 1) * 100, 1),
    'chg3m': {'from': j, 'value': round(fut[j], 2), 'chg': round(last - fut[j], 2), 'pct': round((last / fut[j] - 1) * 100, 1)} if ok3 else None,
    'legs': {'RB=F': round(RB[ASOF], 4), 'HO=F': round(HO[ASOF], 4), 'CL=F': round(CL[ASOF], 4)},
    'missing': miss, 'nonPositive': nonpos,
}
diff = [f'{k}: app {app[k]!r}, ricalcolo {v!r}' for k, v in mine.items() if app[k] != v]
# serie: date compatte (d0 + intervalli in base 36) e centesimi in differenze
s = app['series']
sd = [s['d0']]
for ch in s['gaps']:
    sd.append((date.fromisoformat(sd[-1]) + timedelta(days=int(ch, 36))).isoformat())
acc, sv = 0, []
for k, x in enumerate(s['cd']):
    acc = x if k == 0 else acc + x
    sv.append(acc / s['ps'])
if sd != win:
    diff.append(f'date della serie: app {len(sd)} dal {sd[0]}, ricalcolo {len(win)} dal {win[0]}')
else:
    bad = [(d, a, round(fut[d], 2)) for d, a in zip(sd, sv) if abs(a - round(fut[d], 2)) > 0.0051]
    if bad:
        diff.append(f'valori della serie diversi: {bad[:5]} ({len(bad)})')

# ------------------------------------------------------------------ futuro contro spot EIA
def fred(id_):
    out = {}
    with open(os.path.join(CACHE, f'fred_{id_}.csv')) as f:
        for row in csv.reader(f):
            try:
                out[row[0]] = float(row[1])
            except (ValueError, IndexError):
                pass
    return out


G, H, W = fred('DGASNYH'), fred('DHOILNYH'), fred('DCOILWTICO')
spot = {d: 14 * (2 * G[d] + H[d]) - W[d] for d in G if d in H and d in W and W[d] > 0 and d != '2020-04-20'}
common = sorted(d for d in spot if d in fut)


def corr(a, b):
    ma, mb = statistics.fmean(a), statistics.fmean(b)
    sab = sum((x - ma) * (y - mb) for x, y in zip(a, b))
    return sab / math.sqrt(sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b))


def seg(a, b):
    ds = [d for d in common if a <= d <= b]
    dif = [fut[d] - spot[d] for d in ds]
    dv, fv = [], []
    for i, d in enumerate(ds):
        t = (date.fromisoformat(d) - timedelta(days=91)).isoformat()
        k = None
        for q in range(i, -1, -1):
            if ds[q] <= t:
                k = q
                break
        if k is not None and (date.fromisoformat(d) - date.fromisoformat(ds[k])).days <= 122:
            dv.append(spot[d] - spot[ds[k]])
            fv.append(fut[d] - fut[ds[k]])
    big = max(range(len(ds)), key=lambda i: abs(dif[i]))
    return {'giorni': len(ds), 'da': ds[0], 'a': ds[-1], 'scarto_medio_fut_meno_spot': round(statistics.fmean(dif), 2),
            'scarto_mediano': round(statistics.median(dif), 2), 'dev_std_scarto': round(statistics.stdev(dif), 2),
            'corr_livelli': round(corr([spot[d] for d in ds], [fut[d] for d in ds]), 3),
            'corr_variazioni_3m': round(corr(dv, fv), 3) if len(dv) > 2 else None, 'scarto_massimo': [ds[big], round(dif[big], 2)]}


cmp = {
    'tutto': seg('2000-01-01', '2100-01-01'),
    '11/2000-2005': seg('2000-01-01', '2005-12-31'),
    '01/2006-04/2013': seg('2006-01-01', '2013-04-30'),
    '05/2013-oggi': seg('2013-05-01', '2100-01-01'),
    'ultimi_12_mesi_della_serie_app': seg(win[0], ASOF),
}
last_spot = common[-1]
out = {
    'generato': datetime.now(timezone.utc).isoformat(timespec='seconds'),
    'crack_app': {k: app[k] for k in ('asOf', 'last', 'from', 'sessions', 'pct', 'max12', 'max12Date', 'distPct', 'chg3m')},
    'differenze_app_contro_ricalcolo': diff,
    'serie_confrontata': f'{len(sd)} valori dal {sd[0]} al {sd[-1]}',
    'futuro_contro_spot_EIA': cmp,
    'ultimo_giorno_comune_con_lo_spot': {'data': last_spot, 'futuro': round(fut[last_spot], 2), 'spot': round(spot[last_spot], 2)},
    'massimo_12m_spot_nella_finestra_app': (lambda m: {'data': m, 'spot': round(spot[m], 2), 'futuro': round(fut[m], 2)})(max((d for d in common if d > lo), key=lambda d: spot[d])),
}
json.dump(out, open(os.path.join(ROOT, 'ricerca', 'crack-spread', 'verifica_app.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(out, ensure_ascii=False, indent=1))
sys.exit(1 if diff else 0)
