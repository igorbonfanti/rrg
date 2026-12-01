#!/usr/bin/env python3
"""QA 1.14.0: scarto tra il crack dei future (Yahoo, riscaricato qui) e il crack spot EIA (CSV di FRED della cache della
ricerca: DGASNYH, DHOILNYH, DCOILWTICO), per controllare 0,97 $, 0,967, 23,86 $ (07/11/2022) e 2,87 $ della guida.
Uso: python3 -I spot.py <cartella cache con fred_*.csv>"""
import csv, json, sys, time, urllib.request, urllib.parse, datetime as dt, statistics as st
from zoneinfo import ZoneInfo
CACHE = sys.argv[1]
def fred(k):
    out = {}
    for row in csv.reader(open(f'{CACHE}/fred_{k}.csv')):
        try: out[row[0]] = float(row[1])
        except (ValueError, IndexError): pass
    return out
g, h, w = fred('DGASNYH'), fred('DHOILNYH'), fred('DCOILWTICO')
spot = {d: 14 * (2 * g[d] + h[d]) - w[d] for d in g if d in h and d in w and d != '2020-04-20'}
def yahoo(sym):
    u = f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?period1=0&period2={int(time.time())}&interval=1d'
    r = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (qa check)'}), timeout=40))['chart']['result'][0]
    tz = ZoneInfo(r['meta']['exchangeTimezoneName'])
    return {dt.datetime.fromtimestamp(t, tz).date().isoformat(): c for t, c in zip(r['timestamp'], r['indicators']['quote'][0]['close']) if c is not None}
rb, ho, cl = yahoo('RB=F'), yahoo('HO=F'), yahoo('CL=F')
fut = {d: 14 * (2 * rb[d] + ho[d]) - cl[d] for d in rb if d in ho and d in cl and min(rb[d], ho[d], cl[d]) > 0}
def stats(a, b):
    ds = sorted(d for d in spot if d in fut and a <= d <= b)
    diff = [fut[d] - spot[d] for d in ds]
    i = max(range(len(ds)), key=lambda k: abs(diff[k]))
    return {'giorni': len(ds), 'da': ds[0], 'a': ds[-1], 'scarto_medio_fut_meno_spot': round(st.mean(diff), 2),
            'corr_livelli': round(st.correlation([fut[d] for d in ds], [spot[d] for d in ds]), 3), 'scarto_massimo': [ds[i], round(diff[i], 2)]}
out = {'tutto': stats('2000-01-01', '2099-12-31'), 'ultimi_12_mesi': stats('2025-12-01', '2099-12-31')}
print(json.dumps(out, indent=1))
json.dump(out, open(__file__.replace('.py', '.json'), 'w'), indent=1)
