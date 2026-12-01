#!/usr/bin/env python3
"""QA 1.14.0: numeri del paragrafo #crack-spread (guida.html), di #fonti-ath e del riquadro «i» (index.html, #crkHelp)
contro ricerca/crack-spread/risultati.json, verifica_app.json e sintesi.md.
Uso: python3 -I numeri-testi.py <radice del worktree> <radice del ramo con ricerca/>"""
import json, sys, re, html
W, R = sys.argv[1], sys.argv[2]
res = json.load(open(f'{R}/ricerca/crack-spread/risultati.json'))
ver = json.load(open(f'{R}/ricerca/crack-spread/verifica_app.json'))
sint = open(f'{R}/ricerca/crack-spread/sintesi.md').read()
def text(p, start, end):
    s = open(p).read(); i = s.index(start); j = s.index(end, i)
    return html.unescape(re.sub(r'<[^>]+>', '', s[i:j]))
G = text(f'{W}/guida.html', 'id="crack-spread"', 'La distanza dal massimo degli ultimi 3 anni e il profilo')
F = text(f'{W}/guida.html', 'id="fonti-ath"', '</section>')
I = text(f'{W}/index.html', 'id="crkHelp"', '</div>')
it = lambda x, d: f'{x:.{d}f}'.replace('.', ',')
c1 = res['criterio1']['X20']['tutto']; c2 = res['criterio2']; c3 = res['criterio3']['obiettivi']
fs = ver['futuro_contro_spot_EIA']
vlo06 = c3['VLO_GSPC']['nel_campione']['2006-oggi']
checks = [
 ('guida', G, f"{c1['prima']} casi su {c1['casi']} ({it(c1['quota_prima'],1)}%)", 'criterio1.X20.tutto'),
 ('guida', G, f"a caso ({it(c1['quota_prima_nullo_media'],1)}%)", 'criterio1.X20.tutto.quota_prima_nullo_media'),
 ('guida', G, f"{c2['crack']['tutto']['seguiti']} casi su {c2['crack']['tutto']['episodi']} ({it(c2['crack']['tutto']['quota'],1)}%)", 'criterio2.crack.tutto'),
 ('guida', G, f"contro il {it(c2['base']['tutto']['quota'],1)}%", 'criterio2.base.tutto'),
 ('guida', G, f"{c2['crack']['1986-2005']['seguiti']} su {c2['crack']['1986-2005']['episodi']}, {it(c2['crack']['1986-2005']['quota'],1)}%", 'criterio2.crack.1986-2005'),
 ('guida', G, f"{c2['wti']['1986-2005']['seguiti']} su {c2['wti']['1986-2005']['episodi']}, {it(c2['wti']['1986-2005']['quota'],1)}%", 'criterio2.wti.1986-2005'),
 ('guida', G, f"{it(c3['XLE_SPY']['fuori_campione']['1986-2005→2006-oggi']['aumento'],3)} e {it(c3['XLE_SPY']['fuori_campione']['2006-oggi→1986-2005']['aumento'],3)} di R²", 'criterio3.XLE fuori campione'),
 ('guida', G, f"aggiunge {it(round(vlo06['r2_wti_crack']-vlo06['r2_wti'],2),2)} di R²", 'criterio3.VLO 2006-oggi nel campione'),
 ('guida', G, f"in media {it(-fs['tutto']['scarto_medio_fut_meno_spot'] * -1,2)} $ più basso", 'verifica_app tutto.scarto_medio (spot più basso = fut − spot > 0)'),
 ('guida', G, f"correlazione di {it(fs['tutto']['corr_livelli'],3)}", 'verifica_app tutto.corr_livelli'),
 ('guida', G, f"{it(abs(fs['tutto']['scarto_massimo'][1]),2)} $ ({'/'.join(reversed(fs['tutto']['scarto_massimo'][0].split('-')))})", 'verifica_app tutto.scarto_massimo'),
 ('guida', G, f"in media di {it(fs['ultimi_12_mesi_della_serie_app']['scarto_medio_fut_meno_spot'],2)} $", 'verifica_app ultimi 12 mesi'),
 ('guida', G, "dal 01/12/2025 al 24/11/2026", 'verifica_app ultimi 12 mesi da/a = ' + fs['ultimi_12_mesi_della_serie_app']['da'] + ' ' + fs['ultimi_12_mesi_della_serie_app']['a']),
 ('guida', G, "−37,63 $", 'CL=F 2020-04-20 (ricalcolo Yahoo: -37.630001)'),
 ('guida', G, "più di 4 giorni", 'config/ath.json WTI maxAge 4'),
 ('«i»', I, f"in media {it(fs['tutto']['scarto_medio_fut_meno_spot'],2)} $ in meno", 'verifica_app tutto.scarto_medio (spot)'),
 ('«i»', I, f"fino a {it(abs(fs['tutto']['scarto_massimo'][1]),2)} $ in un giorno, il 07/11/2022", 'verifica_app tutto.scarto_massimo'),
 ('fonti', F, f"in media {it(fs['tutto']['scarto_medio_fut_meno_spot'],2)} $ in più", 'verifica_app tutto.scarto_medio (future)'),
 ('fonti', F, f"fino a {it(abs(fs['tutto']['scarto_massimo'][1]),2)} $", 'verifica_app tutto.scarto_massimo'),
]
out = []
for where, t, s, src in checks:
    out.append(('ok' if s in t else 'NON TROVATO', where, s, src))
# coerenza tra sintesi.md e verifica_app.json sullo scarto medio
m = re.search(r'in media \*\*([\d,]+) \$ più alto\*\*', sint)
out.append(('ok' if m and m.group(1) == it(fs['tutto']['scarto_medio_fut_meno_spot'], 2) else 'DIVERSO', 'sintesi.md', m.group(1) if m else None,
            f"sintesi.md («{m.group(1) if m else '?'} $», 5.734 giorni al 23/11) contro verifica_app.json ({fs['tutto']['scarto_medio_fut_meno_spot']}, {fs['tutto']['giorni']} giorni al {fs['tutto']['a']})"))
for o in out: print(' | '.join(map(str, o)))
json.dump(out, open(__file__.replace('.py', '.json'), 'w'), ensure_ascii=False, indent=1)
