# Crack spread 3-2-1 nella vista 0 · sviluppo della 1.14.0

Decisione dell'utente dopo la ricerca (`sintesi.md`, nessun criterio superato): il paragrafo nella guida **e** un minigrafico
del crack spread dei future sotto la tabella della distanza dal massimo (vista 0), **solo come riferimento**: niente
segnali, soglie o colori di allarme.

## Piano

1. **Pipeline** (`scripts/lib/crack.js`, chiamato da `scripts/fetch_ath.js`):
   - scarica RB=F e HO=F da Yahoo (CL=F è già scaricato per la riga del petrolio: si riusa la stessa risposta);
   - crack 3-2-1 in $/barile = 14 × (2 × RB + HO) − CL (RB e HO in $/gallone, 42/3 = 14), solo nelle sedute con tutte e
     tre le chiusure; le chiusure mancanti si contano per future, le sedute con un prezzo ≤ 0 (CL=F il 20/04/2020) si
     tolgono e si elencano; nessun riempimento;
   - oggetto `crack` nuovo in `data/ath.json` (i campi esistenti non cambiano): `asOf`, `last`, `from`, `sessions`,
     percentile dell'ultimo valore su tutta la storia comune (rango medio, come `backtest.mjs`: (sotto + uguali/2) / n),
     massimo dei 12 mesi (date dopo asOf − 365 giorni) con la data e la distanza in %, variazione a 3 mesi (partenza
     all'ultima seduta ≤ asOf − 91 giorni, non oltre 31 giorni prima: `lag3m` della ricerca), chiusure di oggi dei tre
     future, serie dell'ultimo anno (date compatte, valori in centesimi);
   - future non arrivato, senza sedute comuni o fermo oltre il `maxAge` del petrolio (4 giorni) rispetto all'ultima seduta
     del file: `crack` con i campi a null e `why`;
   - `scripts/check_fresh.js`: `ath.json: crack spread` con il limite del petrolio.
2. **Test** `test/crack.test.js`: formula su valori fatti a mano, allineamento delle date, chiusure mancanti, WTI ≤ 0,
   percentile con pari, massimo dei 12 mesi, 3 mesi, future mancante o vecchio (campi null).
3. **Verifica dei dati** (sotto): serie della pipeline contro lo spot EIA della ricerca (scarto medio e correlazione come
   in `risultati.json`), 3 date verificate a mano su Yahoo; script `script/verifica_app.mjs`.
4. **App**: riquadro sotto la tabella della vista 0 (`js/ath-view.js`, `index.html`, `css/style.css`): valore di oggi
   con la data, minigrafico SVG dell'ultimo anno (data e valore al passaggio del mouse), percentile dal …, distanza dal
   massimo dei 12 mesi, variazione a 3 mesi, bottone «i» con il link a `guida.html#credito-petrolio`; «—» o messaggio se
   il dato manca; riga «Fonti e note» e `guida.html#fonti-ath`.
5. **Guida**: paragrafo in `#credito-petrolio` (testo di `sintesi.md` adattato) e una voce nella vista 0.
6. **Controllo nel browser** `ricerca/qa/browser/v1140.cjs` (deve fallire sulla 1.13.1) e ripasso di v1100-v1130.
7. **Versione 1.14.0**, nota nel README, `docs/sviluppo.md`.

## Verifica dei dati (01/12/2026)

Pipeline lanciata in locale con le risposte di Yahoo salvate
(`ATH_RAW_DIR=ricerca/crack-spread/cache/app node scripts/fetch_ath.js`), poi ricalcolo indipendente in Python, scritto da
capo senza `scripts/lib/crack.js`: `python3 -I ricerca/crack-spread/script/verifica_app.py` → `verifica_app.json`.

**Oggetto `crack` della pipeline contro il ricalcolo: 0 differenze** (tutti i campi e i 251 valori della serie
dell'ultimo anno, dal 01/12/2025 al 30/11/2026). Valori al 30/11/2026: **36,80 $/barile**, serie comune dal 01/11/2000
(6.545 sedute), 93,8° percentile, massimo dei 12 mesi 75,31 $ il 28/08/2026 (−51,1%), 3 mesi −36,61 $ (−49,9%, dal
31/08/2026, 73,41 $). Chiusure mancanti (sedute in cui almeno un altro future c'è): RB=F 2, HO=F 5, CL=F 6; tolto il
20/04/2020 (CL=F −37,63 $).

**Futuro contro spot EIA** (spot = 14 × (2 × DGASNYH + DHOILNYH) − DCOILWTICO di FRED, scaricati il 01/12/2026 con
`scarica.mjs`, ultimo dato 24/11/2026), sulle sedute comuni:

| Tratto | Giorni | Scarto medio futuro − spot | Deviazione | Corr. livelli | Corr. variazioni a 3 mesi | Ricerca (`risultati.json`) |
|---|---|---|---|---|---|---|
| tutto (01/11/2000 → 24/11/2026) | 5.739 | **+0,97 $** | 3,07 | **0,967** | 0,870 | +0,96 $; 3,06; 0,967; 0,869 (5.734 giorni, fino al 17/11) |
| 11/2000-2005 | 690 | +1,16 $ | 1,49 | 0,911 | 0,870 | +1,16; 1,49; 0,911; 0,870 |
| 01/2006-04/2013 | 1.669 | +0,80 $ | 2,74 | 0,962 | 0,886 | +0,80; 2,74; 0,962; 0,886 |
| 05/2013-oggi | 3.380 | +1,02 $ | 3,44 | 0,957 | 0,863 | +1,01; 3,43; 0,958; 0,860 |
| ultimi 12 mesi (01/12/2025 → 24/11/2026) | 248 | **+2,87 $** | 4,71 | 0,959 | 0,964 | — |

- Le piccole differenze con la ricerca vengono dalla settimana in più di dati FRED (5 giorni comuni in più).
- Nell'ultimo anno lo scarto è più largo: il 24/11/2026 il futuro valeva 38,51 $ e lo spot 30,84 $ (+7,67 $); il
  09/10/2026 +16,80 $; il massimo dello spot (78,92 $ il 25/09/2026) era 68,19 $ sui future. Per questo l'app dice che lo
  spot EIA «può differire di diversi dollari». Scarto più grande di sempre: −23,86 $ il 07/11/2022.

**Tre date verificate a mano** (chiusure lette di nuovo da Yahoo, chart v8, con curl, e formula con `bc`):

| Data | RB=F ($/gal) | HO=F ($/gal) | CL=F ($/bbl) | 14 × (2 × RB + HO) − CL | `data/ath.json` |
|---|---|---|---|---|---|
| 30/11/2026 (ultimo) | 2,4342 | 3,6458 | 82,40 | 14 × 8,5142 − 82,40 = **36,7988** | last 36,80 |
| 28/08/2026 (massimo dei 12 mesi) | 3,4899 | 4,3567 | 83,40 | 14 × 11,3365 − 83,40 = **75,3110** | max12 75,31 |
| 31/08/2026 (partenza dei 3 mesi) | 3,4370 | 4,4953 | 85,76 | 14 × 11,3693 − 85,76 = **73,4102** | chg3m.value 73,41 |
