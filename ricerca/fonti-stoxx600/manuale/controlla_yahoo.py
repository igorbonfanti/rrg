"""Controlla i prezzi Yahoo di una lista (uscita di ../meta_yahoo.mjs): errori, ultima seduta, valuta coerente col suffisso.
Uso: python3 -I controlla_yahoo.py risultati/yahoo_proposta_oggi.json 2026-11-27
"""
import json, sys, collections
d = json.load(open(sys.argv[1])); soglia = sys.argv[2]
VAL = {'L': {'GBp', 'GBP', 'EUR', 'USD'}, 'SW': {'CHF', 'EUR'}, 'ST': {'SEK', 'EUR'}, 'CO': {'DKK'}, 'OL': {'NOK'},
       'WA': {'PLN'}, 'IR': {'EUR'}, 'PA': {'EUR'}, 'DE': {'EUR'}, 'MI': {'EUR'}, 'AS': {'EUR'}, 'MC': {'EUR'},
       'HE': {'EUR'}, 'BR': {'EUR'}, 'AT': {'EUR'}, 'VI': {'EUR'}, 'LS': {'EUR'}}
err = {k: v['err'] for k, v in d.items() if v.get('err')}
vecchi = {k: v['lastDate'] for k, v in d.items() if not v.get('err') and (v.get('lastDate') or '') < soglia}
valuta = {k: v['currency'] for k, v in d.items() if not v.get('err') and v.get('currency') not in VAL[k.split('.')[-1]]}
print('simboli', len(d), '| errori', len(err), err)
print('ultima seduta prima del', soglia, ':', len(vecchi), vecchi)
print('valuta diversa da quella attesa per la borsa:', valuta)
print('ultime sedute:', collections.Counter(v.get('lastDate') for v in d.values() if not v.get('err')).most_common(5))
print('valute:', collections.Counter(v.get('currency') for v in d.values() if not v.get('err')))
