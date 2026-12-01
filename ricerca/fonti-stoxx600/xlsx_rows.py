"""Legge un file .xlsx con la sola libreria standard (zipfile + xml) e stampa le righe in JSON.

Uso: python3 -I xlsx_rows.py FILE.xlsx > righe.json
Serve per i file delle posizioni degli ETF (es. Xtrackers), senza dipendenze esterne.
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}


def col_index(ref):
    letters = re.match(r'[A-Z]+', ref).group(0)
    n = 0
    for ch in letters:
        n = n * 26 + (ord(ch) - 64)
    return n - 1


def read_rows(path):
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        root = ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in root.findall('m:si', NS):
            shared.append(''.join(t.text or '' for t in si.iter('{%s}t' % NS['m'])))
    sheets = sorted(n for n in z.namelist() if re.match(r'xl/worksheets/sheet\d+\.xml$', n))
    root = ET.fromstring(z.read(sheets[0]))
    rows = []
    for r in root.iter('{%s}row' % NS['m']):
        vals = {}
        for c in r.findall('m:c', NS):
            t = c.get('t')
            v = c.find('m:v', NS)
            if t == 'inlineStr':
                val = ''.join(x.text or '' for x in c.iter('{%s}t' % NS['m']))
            elif v is None:
                val = ''
            elif t == 's':
                val = shared[int(v.text)]
            else:
                val = v.text
            vals[col_index(c.get('r'))] = val
        if vals:
            rows.append([vals.get(i, '') for i in range(max(vals) + 1)])
    return rows


if __name__ == '__main__':
    json.dump(read_rows(sys.argv[1]), sys.stdout, ensure_ascii=False)
