#!/usr/bin/env python3
"""Controllo QA 1.14.1: cosa farebbe la regola RIC → Yahoo della pipeline con i FUTURI entranti.

Entrata: JSON [{ric, nome, rank, y}] con il simbolo che ricToYahoo (scripts/lib/members.js, con la tabella) dà ai NON
membri della selection list (calcolato a parte con node, file in /tmp). Per i non membri con rank <= LIMITE (i candidati
più probabili a entrare) scarica da Yahoo nome e ultima seduta del simbolo della regola e li classifica:
  - senza prezzi → la pipeline lo conterebbe come non convertito (avviso; oltre 5 la lista si scarta);
  - con prezzi e nome simile → probabilmente giusto;
  - con prezzi e nome diverso → RISCHIO: simbolo sbagliato accettato in silenzio (da rileggere a mano).
Uso: python3 -I nonmembri.py <nonmembri_regola.json> <cache_yahoo.json> <limite rank> <uscita.json>
"""
import json, sys, importlib.util, os
from concurrent.futures import ThreadPoolExecutor

src, cache_path, lim, out_path = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
# riuso le funzioni yahoo() e sim() del programma indipendente (stessa cartella), senza eseguirne il main
here = os.path.dirname(os.path.abspath(__file__))
code = open(os.path.join(here, 'lista_indipendente.py')).read().split('sl_path, main_path')[0]
code_fn = open(os.path.join(here, 'lista_indipendente.py')).read()
ns = {}
exec(code, ns)
start = code_fn.index('cache = json.load'); end = code_fn.index('def candidates')
ns.update({'cache_path': cache_path})
exec(code_fn[start:end], ns)

rows = [r for r in json.load(open(src)) if r['rank'] <= lim]
with ThreadPoolExecutor(8) as ex:
    list(ex.map(lambda r: ns['yahoo'](r['y']) if r['y'] else None, rows))
json.dump(ns['cache'], open(cache_path, 'w'), indent=0)
out = {'senza_simbolo': [], 'senza_prezzi': [], 'nome_simile': [], 'nome_diverso': []}
for r in rows:
    if not r['y']:
        out['senza_simbolo'].append(r); continue
    y = ns['cache'].get(r['y']) or {}
    if not y.get('last'):
        out['senza_prezzi'].append(r); continue
    s = max(ns['sim'](r['nome'], y.get('name') or ''), ns['sim'](r['nome'], y.get('short') or ''))
    r.update({'nome_y': y.get('name'), 'short_y': y.get('short'), 'last': y.get('last'), 'sim': s})
    out['nome_simile' if s >= 0.6 else 'nome_diverso'].append(r)
json.dump(out, open(out_path, 'w'), indent=1, ensure_ascii=False)
print(f'non membri con rank <= {lim}: {len(rows)}')
for k, v in out.items():
    print(f'  {k}: {len(v)}')
for r in sorted(out['nome_diverso'], key=lambda r: r['rank']):
    print(f"   {r['rank']:5} {r['ric']:12} {r['nome'][:30]:30} -> {r['y']:12} {r.get('nome_y')!s:40.40} {r['sim']}")
