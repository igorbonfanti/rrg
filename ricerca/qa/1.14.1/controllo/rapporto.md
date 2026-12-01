# Controllo indipendente della 1.14.1 (STOXX Europe 600 dalla selection list di STOXX), 01/12/2026

Da controllare: ramo `claude/great-noether-2f1ude` a `1910dfd` (commit della 1.14.1 da `79c20c2` a `1910dfd`), contro la 1.14.0 pubblicata su `main` (`eb508c2`).
Lavoro fatto in un worktree separato (`/tmp/qa-141`, staccato, poi rimosso). Non ho modificato l'app, la pipeline, `config/` o `data/` e non ho fatto commit.
I file scaricati da STOXX sono rimasti in `/tmp/qa141-dl/`, fuori dal repository. Sono 11 selection list, da ottobre 2025 a novembre 2026. In questa cartella ci sono solo script, risultati senza dati di STOXX e immagini (le immagini sono escluse da git).

## Verdetto: **NO-GO nella forma attuale; GO quando è corretto R1 (solo testi)**

Il codice fa quello che deve:
- **Lista**: la lista dei membri che produce la pipeline coincide con la mia, ricostruita da zero (600 simboli su 600, e ogni codice RIC dà lo stesso simbolo).
- **Robustezza**: nessuno dei 32 scenari di guasto ferma la corsa. Solo un caso improbabile scrive una lista sbagliata (R5).
- **Test**: il test nuovo prende 8 errori introdotti su 8.

Però **i testi dell'app dicono una cosa che non è vera**. Le selection list dei mesi di revisione (dicembre, marzo, giugno, settembre) non segnano i membri. Quindi:
- la lista non si aggiorna «una volta al mese»;
- i cambi straordinari possono arrivare con circa **due** mesi di ritardo, non uno;
- Recordati resta nella lista fino a gennaio (R1).

Per la regola del progetto, un'approssimazione va detta giusta nell'app.

## Controlli

| # | Controllo | Esito |
|---|---|---|
| 1a | Selection list più recente scaricata dallo stesso indirizzo pubblico (alle 12:46 UTC del 01/12 quella di dicembre risponde 404, l'ultima disponibile è del 02/11/2026): 1.725 righe, 600 membri (200 Large, 200 Mid, 200 Small), 17 borse | ok |
| 1b | Lista costruita da zero in Python (`lista_indipendente.py`), senza `members.js` né `config/sxxp_ric_yahoo.json`. Metodo: regola mia (403 membri) + nome contro nome Yahoo, confrontando con la lista di `main` (194) + 3 abbinamenti a mano (BMWG.DE → BMW.DE, ICAG.L → IAG.L, WDPP.BR → WDP.BR). Risultato: 600 simboli diversi; IVG.MI e KESK0BU0.HE restano senza membro | ok |
| 1c | Pipeline (`loadMembers('SXXP','2026-12-01')` di `scripts/fetch_indices.js`, senza scrivere): 600 simboli, `slDate` 2026-11-02; rispetto alla lista del 12/11 escono IVG.MI e KESK0BU0.HE. **Differenze con la mia lista: 0.** Abbinamento per RIC uguale in tutti i 600 casi; 387 dalla regola e 213 dalla tabella, come dice il README | ok |
| 1d | Nomi: per tutti i 600, nome della selection list contro nome Yahoo, con un punteggio di somiglianza. Ho riletto a mano i 45 punteggi più bassi e tutti i 150 casi di classi, azioni nominative (`n`), privilegiate (`_p`), certificati svizzeri (PS, al portatore) e borse insolite (WA, AT, VI, I, LS, SDB). Campione di 33 in `risultati/campione.md`. Nessun abbinamento sbagliato | ok |
| 1e | Prezzi e valute Yahoo dei 600: 599 con chiusura al 01/12/2026; REC.MI ferma al 24/11 (revocata). Valuta Yahoo uguale a quella della selection list in tutti i casi (GBP → GBp) | ok |
| 2a | 404 su tutti gli indirizzi, errore di rete, pagina HTML con stato 200, colonna `Index Membership` o `RIC` rinominata, separatore virgola, campi tra virgolette, file troncato a 300 membri, 6 membri non convertibili, 6 simboli nuovi senza prezzi: nessun errore che ferma la corsa, ultima lista tenuta, avviso `::warning::SXXP` (`robustezza.mjs`, `risultati/robustezza.txt`) | ok |
| 2b | 5 non convertibili → lista di 595 con avviso; 1 simbolo nuovo senza prezzi → lista di 599 con avviso; Yahoo non raggiungibile con 3 simboli nuovi → 597 con avviso (rientrano la notte dopo) | ok, come da progetto |
| 2c | Colonne in ordine diverso: lette per nome, lista giusta | ok |
| 2d | Nome con `;` tra virgolette in un **non** membro: le colonne si spostano, il non membro diventa membro e la lista scritta ha 601 simboli (+HBR.L), senza avviso | **R5** |
| 2e | Riga di un membro troncata: il membro sparisce senza avviso (599) | **R6** |
| 2f | Mese a cavallo: giorni 1-7 e weekend, dicembre → gennaio con il 01/01 festivo, mese con il file già uscito, file uscito dopo il giorno 7, file del mese nuovo illeggibile. Indirizzi candidati giusti; nessun errore | ok (R4, R7) |
| 2g | **Mese di revisione**: il file del primo giorno del mese ha `Index Membership` vuota. Così nei 4 file reali controllati: 01/12/2025, 02/03, 01/06 e 01/09/2026. La pipeline salta quel file e usa quello del mese prima per tutto il mese, senza avviso | codice ok, **testi R1**, avviso R4 |
| 2h | Richieste a STOXX per corsa: da 1 a 10 (ognuna con un redirect 307); nei mesi di revisione 10 a corsa dopo il giorno 7, con un download di circa 200 kB. Richieste a Yahoo in più: 0 nelle notti normali, una per ogni simbolo nuovo | ok |
| 2i | Stesse regole sui cambi di mese passati (`simula_revisioni.mjs`), con la tabella di allora: alle revisioni di dic. 2025 e mar. 2026 la lista avrebbe perso 4 e 5 membri; a quelle di giu. e set. 2026 sarebbe stata scartata (7 e 12 non convertiti) | come da progetto, **R3** |
| 3a | `git ls-files`: nessun file grezzo di STOXX; `manuale/cache/`, `fonti-stoxx600/cache/` e `abbinamento_*.json` esclusi da `.gitignore`. Commit della 1.14.1 (`79c20c2..1910dfd`): nessun file di STOXX | ok |
| 3b | `config/sxxp_ric_yahoo.json`: solo `nota` e `ric` (213 coppie RIC → simbolo, formato controllato, nessun valore doppio, nessuna riga inutile, nessun nome, peso o rango). Lista scritta dalla pipeline: `index, asOf, source, count, slDate, tickers, changes`, quindi solo simboli, conteggio e data. `prima_lista.json/.txt`: solo simboli e l'indirizzo | ok |
| 3c | Storia del ramo di sviluppo (pubblico): i file grezzi di STOXX ci sono ancora (commit `d6e2876`, tolti dall'albero in `529370a`). Non sono su `main` | **R2** |
| 4a | `npm test`: 223 su 223 | ok |
| 4b | Mutazioni su una copia di `members.js` (`mutazioni.sh`): suffisso .I, limite > → >=, righe senza membership, prezzi non controllati, weekend, trattino della classe, tabella ignorata, meta non scritta. **8 su 8 prese** dal test nuovo | ok |
| 4c | `v1141.cjs` sulla 1.14.1 (server `python3 -m http.server 8851`): 109 su 109. Sulla 1.14.0: 28 falliti su 57 (1440 e 390), come deve. `v1140.cjs` sulla 1.14.1: 211 su 211 | ok |
| 4d | Mio controllo nel browser (`browser_indici.cjs`), 1440 e 390 px, chiaro e scuro: vista Indici e dettaglio SXXP aperti, 0 errori in console, 0 richieste fallite, nessuno scorrimento orizzontale, versione v1.14.1. Il title della nota e la riga delle fonti dicono STOXX e l'aggiornamento mensile | ok, ma il testo è sbagliato (R1) |
| 5 | Coerenza dei testi: README, docs, guida, `config/indices.json` e NOTES dicono le stesse cose, e i numeri (213, 387, 600, −IVG.MI −KESK0BU0.HE, REC.MI al 24/11) tornano con i miei calcoli. Sbagliate in tutti i testi le frasi su mensile, un mese, dicembre | **R1** |

## Rilievi

### R1, da correggere prima di pubblicare: nei mesi di revisione la selection list non segna i membri

I file del primo giorno dei mesi di revisione hanno la colonna `Index Membership` vuota in tutte le righe. Probabilmente è la classifica per la revisione, prima della decisione. I file degli altri mesi sono pieni (600 membri).

| File | Membri |
|---|---|
| 20251001 | 600 |
| **20251201** | **0** |
| 20260102 | 600 |
| 20260202 | 600 |
| **20260302** | **0** |
| 20260401 | 600 |
| **20260601** | **0** |
| 20260701 | 600 |
| **20260901** | **0** |
| 20261001 | 600 |
| 20261102 | 600 |

Il codice regge: il file vuoto si salta e resta quello del mese prima (scenario 8 di `robustezza.mjs`). Ma le conseguenze contraddicono quello che dicono l'app e i documenti:
- la lista cambia 8 volte l'anno (non in marzo, giugno, settembre e dicembre), non «una volta al mese»;
- un cambio straordinario subito dopo una selection list di ottobre, novembre, febbraio, maggio o agosto arriva con la selection list di due mesi dopo: **fino a circa due mesi di ritardo**, non «fino a un mese»;
- in concreto, **REC.MI resta e HBR.L non entra fino alla selection list di gennaio** (atteso il 04/01/2027), non con quella di dicembre;
- la revisione trimestrale (efficace il lunedì dopo il terzo venerdì) arriva con il file del mese dopo, circa 2 settimane dopo: questo è già scritto giusto in `docs/sviluppo.md`.

Testi da correggere:
- `config/indices.json` (`source` di SXXP, title della nota nell'app): «esce una volta al mese… si aggiorna una volta al mese… fino a un mese di ritardo»;
- `guida.html#fonti-idx`: le stesse frasi, più «che segna i 600 membri»;
- `js/version.js` (NOTES 1.14.1): «che segna i 600 membri… una volta al mese… fino a un mese»;
- `README.md`: la nota 1.14.1 («da confermare con la selection list di dicembre», «una volta al mese», «fino a un mese») e la riga 347 dell'Architettura;
- `docs/sviluppo.md`: riga 91 («una volta al mese… fino a un mese») e riga 229 («fino alla selection list di dicembre»);
- `ricerca/fonti-stoxx600/sviluppo.md`: «Atteso: con la selection list di dicembre REC.MI esce…»;
- `ricerca/qa/browser/v1141.cjs`: controlla proprio «una volta al mese» e «fino a un mese di ritardo», va aggiornato insieme.

Riproduzione: scaricare in `/tmp`, per esempio, `…/STOXXSelectionList/2026/September/slpublic_sxxp_20260901.csv` e `…/2025/December/slpublic_sxxp_20251201.csv`, poi contare le righe con `Index Membership` piena: 0. Con `slpublic_sxxp_20261001.csv` sono 600.

È un dato osservato su 4 casi su 4. Il file di dicembre 2026 non è ancora uscito: va ricontrollato quando esce.

### R2, da correggere (decide l'utente; fuori dai commit della 1.14.1, non blocca `main`): file grezzi di STOXX nella storia del ramo pubblico

Il commit `d6e2876` del 01/12, sotto il titolo «1.14.0: correzioni dal controllo dei dati», ha aggiunto `ricerca/fonti-stoxx600/manuale/cache/`, tra cui:
- `sl/slpublic_sxxp_20261001.csv` e `sl/slpublic_sxxp_20261102.csv`;
- `stoxx_index_guide.pdf` e il PDF «Supersector» del 12/09;
- le pagine HTML di stoxx.com.

`529370a` li ha tolti dall'albero, insieme a `risultati/abbinamento_20261102.json` (nomi e RIC di STOXX) e a `risultati/isin_yahoo_sxxp.json` (dal file DWS, aggiunto in `7c328e8`). La storia però non è stata riscritta.

Il ramo è su `origin` e il repository è pubblico, quindi i file si leggono ancora. Riproduzione:
```
git show d6e2876:ricerca/fonti-stoxx600/manuale/cache/sl/slpublic_sxxp_20261102.csv | head -2
```

`main` non li ha: `git ls-tree -r origin/main` non ha `ricerca/`. Non li hanno nemmeno `refs/pull/1` e `refs/pull/2`.

Per toglierli serve riscrivere la storia del ramo (per esempio con `git filter-repo` sui tre percorsi) e fare un force push. Gli oggetti restano raggiungibili su GitHub per hash finché GitHub non li elimina; si può chiedere la pulizia all'assistenza di GitHub.

### R3, minore (va scritto nei documenti con i numeri): a ogni revisione trimestrale servirà quasi sempre aggiornare la tabella a mano

La regola converte bene circa il 60-70% dei membri nuovi. Simulazione sui cambi reali (`simula_revisioni.mjs`, `risultati/simula_revisioni.txt`), con la tabella com'era al mese prima:

| Revisione | Membri nuovi | Non convertiti | Effetto |
|---|---|---|---|
| dic. 2025 | 14 | 3 | lista di 596 |
| mar. 2026 | 14 | 5 | lista di 595 |
| giu. 2026 | 17 | 7 | **lista scartata** |
| set. 2026 | 17 | 12 | **lista scartata** (9 greche) |
| ott. → nov. 2026 | 4 | 1 | lista di 599 |

Cause, oltre a quelle già scritte in `docs/sviluppo.md`:
- il suffisso greco `r` (`NBGr.AT`) diventa `-R` (`NBG-R.AT`), che su Yahoo non esiste mai;
- lo stesso vale per `n` → `-N` (`AIXGn.DE` → `AIXG-N.DE`).

Il risultato è sicuro, perché il controllo dei prezzi ferma i simboli inesistenti. In più, sui 430 non membri tra i primi 800 per i quali la regola dà un simbolo con prezzi, non ho trovato nessun simbolo esistente di un'altra società.

Però, finché la tabella non viene aggiornata:
- con la lista scartata, l'indice resta sui membri vecchi (avviso nel log; `check_fresh` avvisa solo dopo 14 giorni);
- con meno di 6 non convertiti, la lista ha meno di 600 titoli.

Proposte:
- dire nei documenti che è atteso a ogni revisione;
- valutare di togliere `n` e `r` invece di trasformarli in classe. Sulla tabella di oggi, varianti semplici (togliere `n`, `r`, `d`, `c`, la `G` finale dei RIC tedeschi, `_p` → 3) risolverebbero 48 righe su 213.

### R4, minore: file più recente scaricato ma senza membri o illeggibile, e la pipeline torna al mese prima senza avviso

Succede nei mesi di revisione e con un cambio di formato del file nuovo (scenario «file di dicembre con colonne cambiate»).

In più, quando il file c'è ma non si legge (campi tra virgolette, colonne rinominate), il messaggio dice «selection list di STOXX non trovata». Sarebbe più chiaro un avviso del tipo «selection list del 01/12 senza membri o illeggibile: uso quella del 02/11».

### R5, minore (improbabile): parser con `split(';')`

Un campo tra virgolette che contiene `;` in una riga di un non membro sposta le colonne. Il non membro diventa membro e la pipeline scrive una lista di 601 simboli senza avviso (scenario «nome con punto e virgola tra virgolette (un NON membro)»).

Negli 11 file reali controllati non c'è nessuna virgoletta e nessuna riga con un numero di colonne diverso. Rimedio semplice: scartare il file, o la riga con un avviso, se il numero di colonne non è quello dell'intestazione.

### R6, minore: nessun controllo che i membri letti siano 600

Una riga di un membro troncata sparisce senza avviso (lista di 599). Proposta: un avviso quando i membri letti non sono 600.

### R7, minore (improbabile): file pubblicato dopo il giorno 7 del mese

Un file così non viene mai visto e la lista resta su quello del mese prima. Il primo giorno di borsa del mese cade sempre entro il 7, quindi il caso è solo teorico.

## File

Tutti in `ricerca/qa/1.14.1/controllo/`:
- `lista_indipendente.py`: lista da zero, con nomi e prezzi Yahoo; l'uscita con i nomi STOXX resta in `/tmp`.
- `robustezza.mjs`: 32 scenari con un fetch finto su `loadMembers`; uscita in `risultati/robustezza.txt`. L'unico esito diverso dall'atteso è R5.
- `simula_revisioni.mjs`: cambi di mese passati con la tabella di allora; uscita in `risultati/simula_revisioni.txt`.
- `nonmembri.py`: la regola sui non membri tra i primi 800 (futuri entranti), uscita in `/tmp`. Risultato: 2 senza simbolo, 259 senza prezzi, 430 con prezzi e nome giusto (riletti a mano i 37 con il punteggio più basso), 0 di un'altra società.
- `mutazioni.sh`: uscita in `risultati/mutazioni.txt`.
- `browser_indici.cjs`: uscita in `risultati/browser.json` e immagini in `shots/` (escluse da git).
- `risultati/campione.md`: 33 abbinamenti con il nome Yahoo (nessun dato di STOXX oltre ai RIC).

Per rifare (selection list in `/tmp/qa141-dl/`, worktree in `/tmp/qa-141`):
```
python3 -I lista_indipendente.py /tmp/qa141-dl/sl_20261102.csv /tmp/qa141-dl/SXXP_main.json /tmp/qa141-dl/yahoo_cache.json /tmp/qa141-dl/indip.json
node robustezza.mjs /tmp/qa-141 /tmp/qa141-dl/sl_20261102.csv
node simula_revisioni.mjs /tmp/qa-141 /tmp/qa141-dl 20251001:20260102 20260102:20260202 20260202:20260401 20260401:20260701 20260701:20261001 20261001:20261102
bash mutazioni.sh /tmp/qa-141 /tmp/qa141-mut
BASE=http://127.0.0.1:8851/ NODE_PATH=$(npm root -g) node browser_indici.cjs
```
