"""Lista dei membri dello STOXX Europe 600 in simboli Yahoo, ricostruita solo da fonti pubbliche di STOXX:
membri della selection list pubblica (abbinamento RIC -> Yahoo di abbina_ric.py) + cambi annunciati dopo (cambi.json).

Uso (da ricerca/fonti-stoxx600/manuale/):
  python3 -I lista_proposta.py risultati/abbinamento_20261102.json cambi.json ../../../data/index_members/SXXP.json risultati/sxxp_proposta_oggi.json
Stampa il confronto con la lista dell'app.
"""
import json, sys

abb_path, cambi_path, app_path, out_path = sys.argv[1:5]
abb = json.load(open(abb_path))
cambi = json.load(open(cambi_path))
app = json.load(open(app_path))['tickers']

lista = [v['yahoo'] for v in abb['abbinati'].values()]
assert len(lista) == len(set(lista)) == abb['membri_stoxx'], 'abbinamento incompleto o con doppioni'
applicati = []
for c in cambi['cambi']:
    if c['stato'] not in ('confermato', 'da_regola'):
        continue
    if c['esce']:
        assert c['esce'] in lista, c
        lista.remove(c['esce'])
    if c['entra']:
        assert c['entra'] not in lista, c
        lista.append(c['entra'])
    applicati.append(c)
lista.sort()
json.dump({'index': 'SXXP', 'base': abb['file'], 'cambi_applicati': applicati, 'count': len(lista), 'tickers': lista},
          open(out_path, 'w'), indent=1, ensure_ascii=False)
print('membri', len(lista))
print('solo nella lista app (escono):', sorted(set(app) - set(lista)))
print('solo nella lista proposta (entrano):', sorted(set(lista) - set(app)))
print('in comune:', len(set(app) & set(lista)))
