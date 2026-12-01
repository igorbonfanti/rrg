# QA 1.14.0 · dati e codice del crack spread 3-2-1 (controllo indipendente)

Controllo del 01/12/2026 su `c159b47` (1.14.0) contro `948090a`/`4caf27e` (1.13.1, su `main`). Worktree in `/tmp/qa-d14`
(rimosso alla fine). Nessun file dell'app o della pipeline modificato, nessun commit.

**Verdetto: GO**, con 2 correzioni consigliate prima o subito dopo la pubblicazione (nessuna bloccante). Tutti i numeri del
riquadro coincidono con il ricalcolo indipendente. I numeri della guida e del riquadro «i» coincidono con la ricerca.

## Script e file di questo controllo

| File | Cosa fa |
|---|---|
| `ricalcolo.py` | Python, codice proprio (urllib, zoneinfo): riscarica RB=F, HO=F, CL=F da query1, ricalcola tutti i campi di `crack`, controlla allineamento, fuso, ≤ 0 e salti (roll). Uscita `ricalcolo.json` |
| `spot.py` | scarto tra crack dei future (riscaricati) e crack spot EIA (CSV FRED della cache della ricerca). Uscita `spot.json` |
| `casi-limite.mjs` | 16 casi limite di `buildCrack` |
| `mock-yahoo.mjs` | sostituisce `fetch` per far girare `fetch_ath.js` intero con un guasto scelto (RB 404, HO senza rete, CL 404, buco di 46 giorni) |
| `mutazioni.sh` | 8 errori introdotti in una copia di `crack.js`, si guarda se i test li prendono |
| `numeri-testi.py` | 19 numeri della guida, del riquadro «i» e di `#fonti-ath` contro `risultati.json`, `verifica_app.json` e `sintesi.md`. Uscita `numeri-testi.json` |
| `app-casi.cjs` | Playwright: 13 versioni di `data/ath.json` (route), 1440 e 390 px, chiaro e scuro. Esito `app-casi.txt` (214 ok, 0 falliti); immagini in `shots/` (ignorate da git) |
| `main-primo-giro.cjs` | Playwright su `main` + i 13 file dell'app copiati, con il `data/ath.json` di `main`. Esito `main-primo-giro.txt` |

## Controlli

| # | Controllo | Esito |
|---|---|---|
| 1.1 | `node scripts/fetch_ath.js` nel worktree (rete verso Yahoo): 9 mercati su 9, crack 36,80 $ al 30/11/2026 | ok |
| 1.2 | Ricalcolo indipendente (Python, nuovo download): `asOf`, `last`, `legs`, `from`, `sessions`, `pct`, `max12`, `max12Date`, `distPct`, `chg3m` (4 campi), `missing`, `nonPositive` | **0 differenze** |
| 1.3 | Serie dell'ultimo anno: 251 date uguali (dal 01/12/2025 al 30/11/2026), valori uguali al centesimo (scarto dal valore esatto ≤ 0,005) | ok |
| 1.4 | Percentile: codice = rango medio su tutta la storia, ultimo valore compreso; uguale a quanto dicono app («percentile della storia dal 01/11/2000»), guida («dal 2000, il rango medio di tutti i valori») e README. Con altre definizioni: 93,78 / 93,80 / 93,80 (nessun effetto oggi) | ok |
| 1.5 | Allineamento: 7 sedute con uno o due future soli (11/09/2001, 25/11/2004, 03/07/2006, 23-24/11/2006, 28/03/2013, 23/11/2023) → mancanti RB 2, HO 5, CL 6, uguali al file; nessun riempimento | ok |
| 1.6 | Valori ≤ 0: solo CL=F il 20/04/2020 (−37,63 $), tolto ed elencato | ok |
| 1.7 | Fuso: `exchangeTimezoneName` America/New_York; ore UTC delle barre 04:00/05:00 (mezzanotte di New York) e poche intraday; 0 date diverse tra UTC e New York; 0 date doppie; la barra in corso del 01/12 è tolta | ok |
| 1.8 | Roll dei future: dei 100 salti giornalieri più grandi, 42 cadono al cambio di mese di RB/HO (attesi 4,8% dei giorni); dal 2021 salto medio 3,03 $ ai cambi di mese contro 0,98 $ negli altri giorni. Vedi rilievo R1 | **rilievo R1** |
| 2.1 | Casi limite `buildCrack`: future null, tutti null, serie vuota, oggetto senza `dates`, date senza sedute comuni, una sola seduta, chiusure null o NaN, future fermo, limite dei 4 giorni, `ref` null, prezzi ≤ 0, crack sempre negativo, date in ordine inverso, data doppia | 15 su 16 ok |
| 2.2 | Buco di oltre 35 giorni nelle sedute comuni degli ultimi 12 mesi: `encodeDates` lancia un errore, `fetch_ath.js` si ferma e **non scrive `data/ath.json`** | **rilievo R2** |
| 2.3 | `fetch_ath.js` intero con guasti (mock): RB=F 404 e HO=F senza rete → uscita 0, mercati aggiornati, `crack` a null con il motivo, avviso nel log; CL=F 404 → riga WTI tenuta (come in 1.13.1) e crack a null | ok |
| 2.4 | File di ieri senza `crack`: `fetch_ath.js` non lo legge (prove 2.3 partite da un file senza `crack`); `check_fresh.js` lo ignora | ok |
| 2.5 | App con `crack` assente, null, stringa, `last` stringa, campi null, `distPct`/`chg3m.pct` null, serie di 1 seduta, di 2, lunghezze diverse, serie piatta, `ath.json` 404: nessun errore, nessun NaN, «—» o messaggio, tabella dei mercati disegnata, nessuno scorrimento orizzontale | ok (214/214) |
| 2.6 | App con la corsa vera: valore, data, percentile, distanza, 3 mesi uguali al ricalcolo Python; minigrafico con 251 punti; riquadro al passaggio (mouse e tocco) su 5 punti uguale alla serie ricalcolata; «i» con 0,97, 23,86 e 07/11/2022 | ok |
| 3.1 | 19 numeri di guida (`#crack-spread`), riquadro «i» e `#fonti-ath` contro `risultati.json` e `verifica_app.json` (7/18, 38,9%, 32,4%, 18/33, 54,5%, 49,4%, 7/16 43,8%, 6/11 54,5%, 0,027 e 0,002, 0,13, 0,97, 0,967, 23,86 il 07/11/2022, 2,87 dal 01/12/2025 al 24/11/2026, −37,63, 4 giorni) | 19/19 ok |
| 3.2 | Ricalcolo separato dello scarto future − spot (`spot.py`): 5.739 giorni, +0,97 $, correlazione 0,967, massimo −23,86 il 07/11/2022; ultimi 12 mesi +2,87 $ | ok |
| 3.3 | `sintesi.md` dice ancora 0,96 $ (5.734 giorni al 23/11) | **rilievo R4** |
| 4.1 | `check_fresh.js`: diff contro 1.13.1 = solo righe aggiunte (`crackWarning`, un commento, una riga in `main`), 0 righe tolte; `test/pipeline.test.js` della 1.13.1 passa (11/11) con il codice nuovo; il crack non entra in `staleData` (mai errore) | ok |
| 4.2 | `npm test` nel worktree: 213/213 | ok |
| 4.3 | Mutazioni di `crack.js`: formula, percentile, 3 mesi a 61 giorni, massimo su tutta la storia, distanza invertita, `maxAge` ignorato, mancanti accettati → presi; `≤ 0` cambiato in `< 0` → non preso | 7 su 8, **rilievo R3** |
| 5.1 | File da copiare su `main` (diff `4caf27e`..`c159b47` senza `ricerca/`): 13 file dell'app; da **non** copiare `data/`, `ricerca/` e i file solo del ramo (`.claude/`, `CLAUDE.md`, `docs/`, `.gitignore`) | nota |
| 5.2 | `main` + i 13 file: `npm test` 213/213, `check_fresh.js` ok | ok |
| 5.3 | `main` + i 13 file con il `data/ath.json` di `main` (senza `crack`): «—» e «Crack spread non disponibile (dato non presente in data/ath.json): tornerà dopo il prossimo aggiornamento.», tabella con 9 righe, versione v1.14.0, nessun errore, 1440 e 390, chiaro e scuro | ok |
| 5.4 | Primo giro notturno simulato su `main`: `fetch_ath.js` scrive `crack` (uguale alla corsa del worktree), `check_fresh.js` ok, l'app mostra 36,80 $ | ok |

## Rilievi

### R1 · da correggere · i cambi di contratto pesano su distanza dal massimo e variazione a 3 mesi, e il riquadro «i» non lo dice

I numeri sono calcolati bene, ma due dei quattro (distanza dal massimo dei 12 mesi −51,1% e 3 mesi −36,61 $, −49,9%) sono
fatti in buona parte dei salti del future continuo. Il massimo dei 12 mesi (28/08/2026) e la partenza dei 3 mesi
(31/08/2026) cadono proprio prima del cambio di specifica della benzina RBOB da estiva a invernale: il 01/09/2026 il crack
perde 10,37 $ in un giorno (RB=F −8,78%, mentre HO=F +4,05% e CL=F +5,2%; il contratto di dicembre RBZ26 quel giorno sale del
2,9%). Dopo il 31/08, i salti ai cambi di mese di RB/HO (01/09, 01/10, 02/11) sommano −27,25 $ sui −36,61 $ dei 3 mesi.
Con contratti fissi (RBZ26, HOZ26, CLF27, gli stessi di oggi) il crack passa da 53,43 $ (31/08) a 36,80 $: −16,63 $, −31,1%
(dal 28/08: −29,3%).

La guida lo dice in generale («a ogni cambio di contratto il livello può saltare»), quindi la regola di CLAUDE.md è
rispettata al minimo. Ma il riquadro «i» (`#crkHelp`) e la nota non ne parlano, e il README dice che le approssimazioni,
salti ai cambi di contratto compresi, sono dette anche nel «riquadro «i»». Proposta: una frase in `#crkHelp` (e
correggere il README di conseguenza), per esempio «Future continui: a ogni cambio di contratto il livello salta, molto a
settembre, quando la benzina passa alla specifica invernale; il massimo dei 12 mesi e la variazione a 3 mesi
comprendono questi salti». Il cambio di formula (per esempio contratti fissi o rettifica dei roll) è una regola: da
decidere con l'utente.

Riprodurre: `python3 -I ricalcolo.py /tmp/qa-d14/data/ath.json` → `salti_maggiori_ultimo_anno` in `ricalcolo.json`;
contratti fissi: `query1.finance.yahoo.com/v8/finance/chart/RBZ26.NYM` (e `HOZ26.NYM`, `CLF27.NYM`), chiusure del 31/08
e del 30/11/2026, formula 14 × (2 × RB + HO) − CL.

### R2 · da correggere · un buco di oltre 35 giorni nella serie dell'anno ferma tutto `fetch_ath.js`

`buildCrack` codifica la serie con `encodeDates`, che lancia un errore se due sedute comuni distano più di 35 giorni.
`fetch_ath.js` chiama `buildCrack` fuori da ogni `try` e `main()` non ha `catch`: il processo esce con codice 1 prima di
scrivere `data/ath.json` e `data/ath_history.json`, quindi quella notte non si aggiornano nemmeno i 9 mercati. Questo
contraddice il commento del codice, il README e il workflow («il passo non fallisce per questo»). Serve un buco di oltre 35
giorni in uno dei tre future dentro gli ultimi 12 mesi, con il future di nuovo aggiornato alla fine (se è fermo alla fine
scatta prima il controllo dei 4 giorni): è poco probabile, ma le conseguenze sono grandi. Correzione minima: `try/catch`
intorno a `buildCrack` in `fetch_ath.js`, con `emptyCrack(motivo)` nel `catch`, più un test.

Riprodurre:
```
cd /tmp/qa-d14 && mkdir -p /tmp/raw && ATH_RAW_DIR=/tmp/raw node scripts/fetch_ath.js
QA_RAW=/tmp/raw QA_CASO=buco node --import <questa cartella>/mock-yahoo.mjs scripts/fetch_ath.js
# Error: intervallo di 48 giorni tra 2026-02-27 e 2026-04-16 (encodeDates ← buildCrack ← main); data/ath.json invariato
node <questa cartella>/casi-limite.mjs /tmp/qa-d14     # caso «buco di 46 giorni»
```

### R3 · minore · nessun test sul prezzo esattamente 0

Con `v[k] <= 0` cambiato in `v[k] < 0` in `crackSeries` tutti i test passano: il test usa solo −37,63. Basta una seduta a 0
in `test/crack.test.js`. Riprodurre: `bash mutazioni.sh /tmp/qa-d14` (mutazione M3).

### R4 · minore · `sintesi.md` della ricerca e l'app danno uno scarto medio diverso

Guida, riquadro «i», `#fonti-ath` e README usano 0,97 $ (`verifica_app.json`: 5.739 giorni, fino al 24/11/2026,
confermato da `spot.py`). `ricerca/crack-spread/sintesi.md` dice ancora 0,96 $ (5.734 giorni, fino al 23/11; anche
«punte fino a −23,86 $» e «+0,96 $» in «Limiti»). Entrambi si possono ricalcolare, ma il documento citato dalla guida
dovrebbe avere lo stesso numero, oppure dire che il valore dell'app viene da `verifica_app.json`.

### R5 · minore · «2,87 $» senza il verso

Guida: «dal 01/12/2025 al 24/11/2026 è stato in media di 2,87 $». Il verso (futuro sopra lo spot) non è detto, e la frase
prima parla di «spot più basso». Proposta: «… il future è stato in media 2,87 $ sopra lo spot».

### R6 · minore · nessun controllo sulla storia accorciata del crack

Per i mercati `pickStats` rifiuta una storia accorciata di oltre 30 giorni. Per il crack no: se una notte Yahoo desse a RB=F
solo gli ultimi anni, il percentile cambierebbe senza avvisi. L'inizio della storia («dal 01/11/2000») è scritto nel
riquadro, quindi si vedrebbe. Si potrebbe aggiungere un avviso in `crackWarning` se `from` è dopo il 2000-12-31.

## Note

- La corsa delle 22:40 UTC toglie la barra del giorno dei future (per Yahoo la seduta finisce alle 23:59 di New York): il
  crack, come la riga WTI già dalla 1.10, è quello della seduta prima, con la data scritta. Non è nuovo.
- Il percentile su tutta la storia in dollari tende verso l'alto (il crack in dollari cresce nel tempo, come dice
  `sintesi.md`). L'app lo dice come «percentile della storia dal 01/11/2000», e va bene come riferimento.
