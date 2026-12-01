#!/usr/bin/env python3
"""
QA 1.14.0 - ricalcolo indipendente del campo `crack` di data/ath.json (crack spread 3-2-1 dei future).

Scarica di nuovo da Yahoo (query1, endpoint chart v8) le chiusure giornaliere di RB=F, HO=F, CL=F, con codice proprio
(urllib, zoneinfo), ricalcola tutti i campi e li confronta con un data/ath.json dato come argomento.
Controlla anche: allineamento delle date, date duplicate, chiusure mancanti, valori <= 0, fuso delle date, salti grandi
(roll dei future).

Uso: python3 -I ricalcolo.py <percorso data/ath.json> [cartella di uscita]
"""
import json, sys, os, math, time, urllib.request, datetime as dt
from zoneinfo import ZoneInfo
from collections import Counter

ATH = sys.argv[1]
OUTDIR = sys.argv[2] if len(sys.argv) > 2 else os.path.dirname(os.path.abspath(__file__))
SYMS = ['RB=F', 'HO=F', 'CL=F']
NY = ZoneInfo('America/New_York')


def get(sym):
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?period1=0&period2={int(time.time())}&interval=1d'
    for k in range(4):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (qa check)'})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)['chart']['result'][0]
        except Exception as e:  # noqa
            err = e
            time.sleep(1 + 2 * k)
    raise err


import urllib.parse
now = time.time()
rep = {'scaricato': dt.datetime.utcnow().isoformat() + 'Z', 'futures': {}}
closes = {}
for s in SYMS:
    res = get(s)
    meta = res['meta']
    tz = ZoneInfo(meta.get('exchangeTimezoneName') or 'America/New_York')
    ts = res['timestamp']
    cl = res['indicators']['quote'][0]['close']
    reg = (meta.get('currentTradingPeriod') or {}).get('regular') or {}
    d = {}
    dup, nulls, utc_ne_local, dropped_open = [], 0, 0, []
    hours = Counter()
    for t, c in zip(ts, cl):
        local = dt.datetime.fromtimestamp(t, tz)
        day = local.date().isoformat()
        hours[dt.datetime.utcfromtimestamp(t).strftime('%H:%M')] += 1
        if dt.datetime.utcfromtimestamp(t).date().isoformat() != day:
            utc_ne_local += 1
        # barra della seduta non ancora chiusa: dentro l'orario regolare corrente e prima della fine (+1 h)
        if reg and t >= reg.get('start', 1e18) and now < reg.get('end', 0) + 3600:
            dropped_open.append(day); continue
        if c is None:
            nulls += 1; continue
        if day in d:
            dup.append(day)
        d[day] = c
    closes[s] = d
    days = sorted(d)
    rep['futures'][s] = {'tz': meta.get('exchangeTimezoneName'), 'prima': days[0], 'ultima': days[-1], 'sedute': len(days),
                         'chiusure_null': nulls, 'date_duplicate': dup, 'date_utc_diverse_da_locali': utc_ne_local,
                         'barra_aperta_tolta': dropped_open, 'ore_utc_piu_frequenti': hours.most_common(6),
                         'valori_le_0': [(k, v) for k, v in d.items() if v <= 0]}

# --- serie del crack: unione delle date dalla prima seduta comune
alld = sorted(set().union(*[set(closes[s]) for s in SYMS]))
first = next(x for x in alld if all(x in closes[s] for s in SYMS))
miss = {s: 0 for s in SYMS}
nonpos = []
D, V, LEG = [], [], []
for x in alld:
    if x < first:
        continue
    have = [s for s in SYMS if x in closes[s]]
    if len(have) < 3:
        for s in SYMS:
            if s not in have:
                miss[s] += 1
        continue
    rb, ho, cl = (closes[s][x] for s in SYMS)
    if min(rb, ho, cl) <= 0:
        nonpos.append(x); continue
    D.append(x); V.append(42.0 / 3.0 * (2.0 * rb + ho) - cl); LEG.append((rb, ho, cl))

n = len(V)
last = V[-1]; asof = D[-1]
# percentile con il rango medio, calcolato con l'ordinamento (algoritmo diverso dal conteggio dell'app)
sv = sorted(V)
import bisect
lo_i = bisect.bisect_left(sv, last); hi_i = bisect.bisect_right(sv, last)
pct = 100.0 * (lo_i + (hi_i - lo_i) / 2.0) / n
# percentili alternativi, per dire quanto pesa la definizione
pct_le = 100.0 * hi_i / n
pct_lt = 100.0 * lo_i / n
pct_prima = 100.0 * bisect.bisect_left(sorted(V[:-1]), last) / (n - 1)
asof_d = dt.date.fromisoformat(asof)
lo12 = (asof_d - dt.timedelta(days=365)).isoformat()
w = [(x, v) for x, v in zip(D, V) if x > lo12]
mx_d, mx = max(w, key=lambda p: (p[1], -dt.date.fromisoformat(p[0]).toordinal()))
t91 = (asof_d - dt.timedelta(days=91)).isoformat()
cand = [(x, v) for x, v in zip(D, V) if x <= t91]
chg = None
if cand:
    fx, fv = cand[-1]
    if (asof_d - dt.date.fromisoformat(fx)).days <= 122:
        chg = {'from': fx, 'value': round(fv, 2), 'chg': round(last - fv, 2), 'pct': round((last / fv - 1) * 100, 1) if fv > 0 else None}

mine = {'asOf': asof, 'last': round(last, 2), 'legs': {s: round(l, 4) for s, l in zip(SYMS, LEG[-1])}, 'from': D[0],
        'sessions': n, 'pct': round(pct, 1), 'max12': round(mx, 2), 'max12Date': mx_d,
        'distPct': round((last / mx - 1) * 100, 1), 'chg3m': chg, 'missing': miss, 'nonPositive': nonpos}
rep['ricalcolo'] = mine
rep['percentili_alternativi'] = {'rango_medio': round(pct, 2), 'minori_o_uguali': round(pct_le, 2), 'minori': round(pct_lt, 2),
                                 'storia_prima_di_oggi': round(pct_prima, 2)}

# --- confronto con data/ath.json
app = json.load(open(ATH))['crack']
diff = []
for k, v in mine.items():
    a = app.get(k)
    if k == 'chg3m':
        for kk in v:
            if v[kk] != a[kk] and not (isinstance(v[kk], float) and abs(v[kk] - a[kk]) < 1e-9):
                diff.append([f'chg3m.{kk}', a[kk], v[kk]])
    elif isinstance(v, dict):
        for kk in v:
            if v[kk] != a.get(kk):
                diff.append([f'{k}.{kk}', a.get(kk), v[kk]])
    elif v != a:
        diff.append([k, a, v])
# serie dell'ultimo anno (decodifica propria del formato d0/gaps/cd/ps)
s = app['series']
sd = [s['d0']]
for ch in s['gaps']:
    sd.append((dt.date.fromisoformat(sd[-1]) + dt.timedelta(days=int(ch, 36))).isoformat())
acc, sv2 = 0, []
for i, c in enumerate(s['cd']):
    acc = c if i == 0 else acc + c
    sv2.append(acc / s['ps'])
wd = [x for x, _ in w]; wv = [v for _, v in w]
ser = {'app_n': len(sd), 'ricalcolo_n': len(wd), 'date_uguali': sd == wd}
ser['max_scarto_valori'] = max(abs(a - round(b, 2)) for a, b in zip(sv2, wv)) if len(sv2) == len(wv) else None
ser['max_scarto_dal_valore_esatto'] = max(abs(a - b) for a, b in zip(sv2, wv)) if len(sv2) == len(wv) else None
rep['serie_ultimo_anno'] = ser
rep['serie_valori'] = {x: round(v, 2) for x, v in w}
if not ser['date_uguali'] or (ser['max_scarto_valori'] is None or ser['max_scarto_valori'] > 0.0051):
    diff.append(['series', 'diversa', ser])
rep['differenze_app_contro_ricalcolo'] = diff

# --- allineamento: sedute con 1 o 2 future soltanto (dopo la prima comune)
part = []
for x in alld:
    if x < first: continue
    have = [s for s in SYMS if x in closes[s]]
    if 0 < len(have) < 3:
        part.append({'data': x, 'mancano': [s for s in SYMS if s not in have], 'giorno': dt.date.fromisoformat(x).strftime('%a')})
rep['sedute_incomplete'] = part

# --- salti piu' grandi della serie e roll
def last_bday(y, m):
    d = (dt.date(y, m % 12 + 1, 1) if m < 12 else dt.date(y + 1, 1, 1)) - dt.timedelta(days=1)
    while d.weekday() >= 5: d -= dt.timedelta(days=1)
    return d
jumps = []
for i in range(1, n):
    dv = V[i] - V[i - 1]
    x = dt.date.fromisoformat(D[i]); xp = dt.date.fromisoformat(D[i - 1])
    # RB e HO scadono l'ultimo giorno lavorativo del mese: il future continuo cambia contratto alla seduta dopo
    rbho_roll = xp.month != x.month and (xp == last_bday(xp.year, xp.month) or (last_bday(xp.year, xp.month) - xp).days <= 3)
    # CL scade 3 giorni lavorativi prima del 25 del mese (o del giorno lavorativo prima): finestra 19-23
    cl_roll = 18 <= xp.day <= 23 and (x - xp).days <= 4 and 19 <= x.day <= 26
    legs_pct = [(LEG[i][k] / LEG[i - 1][k] - 1) * 100 for k in range(3)]
    jumps.append({'data': D[i], 'prima': D[i - 1], 'salto': round(dv, 2), 'salto_pct_crack': round(dv / abs(V[i - 1]) * 100, 1) if V[i - 1] else None,
                  'RB%': round(legs_pct[0], 2), 'HO%': round(legs_pct[1], 2), 'CL%': round(legs_pct[2], 2),
                  'cambio_mese_RB_HO': rbho_roll, 'finestra_scadenza_CL': cl_roll})
top = sorted(jumps, key=lambda j: -abs(j['salto']))[:20]
rep['salti_maggiori_tutta_la_storia'] = top
yr = [j for j in jumps if j['data'] > lo12]
rep['salti_maggiori_ultimo_anno'] = sorted(yr, key=lambda j: -abs(j['salto']))[:12]
# quota di salti grandi al cambio di mese contro quota attesa
big = sorted(jumps, key=lambda j: -abs(j['salto']))[:100]
rep['top100_al_cambio_mese_RB_HO'] = sum(j['cambio_mese_RB_HO'] for j in big)
rep['quota_attesa_cambio_mese'] = round(sum(j['cambio_mese_RB_HO'] for j in jumps) / len(jumps) * 100, 1)
# media dei salti assoluti nei giorni di cambio mese contro gli altri, ultimi 5 anni
rec = [j for j in jumps if j['data'] >= '2021-01-01']
a1 = [abs(j['salto']) for j in rec if j['cambio_mese_RB_HO']]; a0 = [abs(j['salto']) for j in rec if not j['cambio_mese_RB_HO']]
rep['salto_assoluto_medio_dal_2021'] = {'cambio_mese': round(sum(a1) / len(a1), 2), 'altri_giorni': round(sum(a0) / len(a0), 2), 'n_cambio_mese': len(a1)}

json.dump(rep, open(os.path.join(OUTDIR, 'ricalcolo.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: rep[k] for k in ['ricalcolo', 'percentili_alternativi', 'serie_ultimo_anno', 'differenze_app_contro_ricalcolo']}, indent=1, ensure_ascii=False))
print('futures', json.dumps({k: {kk: vv for kk, vv in v.items() if kk != 'ore_utc_piu_frequenti'} for k, v in rep['futures'].items()}, ensure_ascii=False))
print('sedute incomplete', len(part), part[-15:])
print('top100 cambio mese', rep['top100_al_cambio_mese_RB_HO'], 'attesa %', rep['quota_attesa_cambio_mese'], rep['salto_assoluto_medio_dal_2021'])
for j in rep['salti_maggiori_ultimo_anno']: print(j)
