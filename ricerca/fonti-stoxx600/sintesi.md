# STOXX Europe 600: una nuova fonte per la composizione (ricerca del 01/12/2026)

Fase di ricerca: l'app e la pipeline non sono state toccate.

## In breve

- Il file di iShares EXSA usato oggi non c'è più. Il vecchio indirizzo e il link CSV della nuova pagina rispondono 404. Il pulsante «Herunterladen» della nuova pagina passa da `varnish-api`, che è escluso.
- **La fonte migliore è il file delle posizioni di Xtrackers Stoxx Europe 600 UCITS ETF 1C** (LU0328475792). L'ETF replica l'indice in modo fisico e pieno. Il file `.xlsx` si scarica dal link visibile «Komplette Wertpapierliste herunterladen» della pagina prodotto, senza login.
- Il file ha 607 righe di azioni. Tolte 4 righe che non sono membri dell'indice e unite 3 coppie di righe doppie, restano **600 simboli Yahoo**.
  - Di questi, **599 sono in comune** con l'ultima lista buona (`data/index_members/SXXP.json`, 602 simboli).
  - **1 è nuovo**: HBR.L.
  - **3 escono**: IVG.MI, REC.MI e KESK0BU0.HE. Il terzo è un simbolo sbagliato che oggi è nella lista dell'app.
- Il file **non ha il ticker**: ha l'ISIN, il nome, il paese e la valuta. Per avere il simbolo Yahoo serve quindi una tabella ISIN → simbolo, tenuta nel repository. Il punto di partenza è `risultati/isin_yahoo_sxxp.json`, con 607 ISIN. La tabella va aggiornata a mano a ogni revisione trimestrale (marzo, giugno, settembre, dicembre).
- I termini d'uso di DWS sono restrittivi, come quelli di iShares che già si usano: decide l'utente.

## 1. Fonti esaminate

| Fonte | URL | Formato | Replica | Esito |
|---|---|---|---|---|
| iShares EXSA (DE), vecchio link | `ishares.com/de/privatanleger/de/produkte/251931/x/latest-holdings.csv` | CSV | fisica, piena | **404** |
| iShares EXSA (DE), nuova pagina | link nascosto «Download latest fund holdings CSV data», `…/251931/ishares-stoxx-europe-600-ucits-etf-de/latest-holdings.csv` (la pagina lo dichiara come Dataset con `dateModified 20261127`) | CSV | — | **404**. Il pulsante visibile «Herunterladen» punta a `blackrock.com/varnish-api/…/get-fund-document`: **escluso** (API interna) |
| iShares STOXX Europe 600 UCITS ETF EUR (Acc), gemello irlandese (E600, 349428, lanciato il 05/08/2026) | `ishares.com/uk/individual/en/products/349428/…/latest-holdings.csv` | CSV | fisica | **400 «Unknown site: uk»**. Anche qui il pulsante visibile passa da `varnish-api`: escluso |
| iShares EXSA sul sito svizzero (ancora con la vecchia piattaforma) | link visibile «Fondspositionen und Kennzahlen» → `…/1495092304805.ajax?fileType=csv&fileName=EXSA_holdings&dataType=fund` | CSV | fisica, piena | è un endpoint `.ajax`: **escluso** dalle regole del progetto, e non scaricato (anche il controllo dei permessi l'ha bloccato). `…/x/latest-holdings.csv` sul sito svizzero: 404. Dopo alcune richieste il sito ha risposto 403, quindi mi sono fermato |
| iShares, altri siti nazionali (AT, FR, ES, NL, IT) | `…/251931/x/latest-holdings.csv` | — | — | 404, oppure una pagina generica senza il prodotto |
| **Xtrackers Stoxx Europe 600 UCITS ETF 1C** (DWS) | `https://etf.dws.com/etfdata/export/GBR/ENG/excel/product/constituent/LU0328475792/` (porta a `etf.deutsche-am.com`; in tedesco `…/DEU/DEU/…`) | XLSX, un foglio: Name, ISIN, Country, Currency, Exchange, Type of Security, Weighting | **Direkte Replikation (Physisch), Volle Replikation** (dalla pagina) | **funziona**. Il link è visibile nella scheda delle posizioni («Komplette Wertpapierliste herunterladen»), controllato con un browser vero (`link_pagina.cjs`). La data delle posizioni è sulla pagina («Quelle: DWS 27.11.2026» il 01/12), non nel file. `cache-control: max-age=3600` |
| Xtrackers Stoxx Europe 600 1D (LU2581375156) | stesso schema di URL | XLSX | stesso fondo, altra classe | stessi 607 ISIN: utile come riserva, ma **non** come controllo indipendente |
| Amundi Core Stoxx Europe 600 (LU0908500753) | pagina con il link «KOMPONENTEN DES ETFS HERUNTERLADEN», senza indirizzo | — | fisica, piena | il file nasce nel browser dalle chiamate `POST /mapi/ProductAPI/getProductsData`: API interna, **esclusa** (`amundi_check.cjs`) |
| Invesco STOXX Europe 600 | — | — | **sintetica** (swap) | le posizioni non sono l'indice: non serve |
| STOXX, PDF «CurrentComponents» | `stoxx.com/document/Bookmarks/CurrentComponents/SXXP.pdf` | PDF | — | pubblico, ma **datato 12/07/2023** (dentro c'è ancora LXI REIT) e solo con i nomi, senza ISIN né ticker: **inutile** |
| STOXX, pagina «Index updates» | `stoxx.com/web/stoxxcom/index-updates` | HTML e PDF | — | pubblica. Riporta le singole cancellazioni (es. «RECORDATI to be deleted», 16/11/2026) e gli spin-off (es. «SKF B spins off SKF VERTEVO B», 23/11/2026). È **utile per controllare** le differenze, non come lista |

Ho escluso TradingView, StockCharts, Bloomberg (compreso OpenFIGI, che è di Bloomberg), ICE e i siti terzi (justETF, stockanalysis, investing).

**Termini d'uso.**
- DWS (`etf.dws.com/en-gb/footer/terms-of-use/`, punto 5.1): «It is therefore not permitted to download, reproduce and/or distribute the website in whole or in part or the material on this website without the prior written consent of DWS other than what is permitted by law». Più sotto: «Any copying, publication, reproduction […] requires the prior written consent of DWS».
- iShares (`ishares.com/de/privatanleger/de/nutzungsbedingungen`, la fonte usata finora): «nur für Ihren persönlichen und internen Gebrauch» e il divieto di «kopieren, publizieren, verbreiten […]».

Le due fonti hanno quindi limiti simili. L'app pubblicherebbe solo l'elenco dei simboli dei membri dell'indice, non il file, i pesi o i nomi di DWS. Se questo basta lo **decide l'utente**.

## 2. Confronto con l'ultima lista buona

Lista vecchia: `data/index_members/SXXP.json`. Fonte: iShares EXSA, `asOf` 12/11/2026, posizioni al 14/10/2026, 602 simboli.
Lista nuova: Xtrackers, posizioni al 27/11/2026, file scaricato il 01/12/2026.

| Voce | Numero |
|---|---|
| Righe di azioni nel file Xtrackers | 607 |
| Righe escluse (non sono membri) | 4 |
| Righe doppie (seconda riga con il premio di fedeltà francese) | 3 (AI.PA, OR.PA, ENGI.PA) |
| **Simboli Yahoo nella lista nuova** | **600** |
| Abbinati per nome (ISIN → simbolo della lista vecchia, con la valuta come vincolo) | 586 ISIN |
| Abbinati a mano (nome troppo diverso o riga doppia) | 17 ISIN |
| **In comune con la lista vecchia** | **599** |
| Solo nella nuova | 1: **HBR.L** (Harbour Energy) |
| Solo nella vecchia | 3: **IVG.MI** (Iveco), **REC.MI** (Recordati), **KESK0BU0.HE** |
| Simboli nuovi con prezzi su Yahoo | 600 su 600 (`scripts/lib/yahoo.js`, `fetchChart`). L'ultima seduta è il 01/12/2026 per tutti |

Perché le liste sono diverse:
- **REC.MI**: STOXX ha annunciato «RECORDATI to be deleted» il 16/11/2026. Su Yahoo l'ultimo prezzo è del 24/11/2026: il titolo è uscito dalla borsa.
- **IVG.MI**: Iveco non è più nel file Xtrackers. Su Yahoo il titolo tratta ancora (14,355 € il 01/12). Probabilmente è uscito dall'indice dopo il 14/10 per l'offerta di acquisto: **da confermare** con le notizie di STOXX di ottobre, che la pagina «Index updates» non mostra più.
- **KESK0BU0.HE**: è un errore della lista di oggi. Il 09/11 il parser EXSA ha preso il codice di una riga provvisoria di Kesko («KESKO OYJ INTERIM»), e Yahoo risponde 404. Kesko B è già nella lista come KESKOB.HE. Nella cronologia `changes` di SXXP.json ci sono anche le voci `-.DE` e `-.HE`, entrate e poi uscite: il parser EXSA accetta ticker uguali a «-».
- **HBR.L**: Harbour Energy è nel file Xtrackers con un peso normale (0,02%), non come avanzo. È probabilmente il sostituto di una cancellazione (Iveco o Recordati), ma **non ho trovato l'avviso di STOXX** che lo conferma.

Righe escluse e perché:
- `IE00BZ3FDF20`: senza nome, 0,35%. È il fondo monetario «Deutsche Managed Euro Fund Z-Class», segnato per errore come azione.
- `GB00B7FC0762`: NMC Health, peso 3·10⁻¹⁰. È un titolo sospeso dal 2020 e rimasto nel fondo.
- `SE0030336244`: SKF Vertevo B, spin-off di SKF del 23/11/2026. Di solito STOXX tiene uno spin-off nell'indice solo per pochi giorni. **Da confermare.**
- `FI4000625488`: «KESKO OYJ INTERIM», una riga provvisoria.

Controlli indipendenti:
- Il file è stato letto con due programmi diversi, con gli stessi risultati (607, 600, 599, +1, −3):
  - `xlsx_rows.py` + `abbina.py` + `confronto.py`, in Python (zipfile/xml);
  - `prova_parser_xtrackers.mjs`, in Node (zlib e regex, senza dipendenze), sia sul file inglese sia su quello tedesco.
- Ho controllato a occhio 25 abbinamenti per nome scelti a caso (seme 600): erano tutti giusti (es. Heineken Holding → HEIO.AS, Atlas Copco A → ATCO-A.ST).
- Gli abbinamenti con il punteggio più basso sono tutti giusti: CSG.AS (0,75), ORSTED.CO (0,77), MAERSK-B.CO, GBLB.BR, JMT.LS (0,80-0,81).
- I simboli davvero nuovi sono solo 1, quindi il controllo dei prezzi su Yahoo l'ho fatto su **tutti i 600**, non su un campione di 20.

## 3. Raccomandazione

**Fonte:** Xtrackers 1C, `https://etf.dws.com/etfdata/export/GBR/ENG/excel/product/constituent/LU0328475792/`. Come riserva c'è la classe 1D (LU2581375156), che ha lo stesso contenuto. Prima serve il sì dell'utente sui termini d'uso di DWS.

Cosa cambierebbe in `scripts/lib/members.js` (da discutere prima, non fatto):
1. **Un nuovo `kind: 'xtrackers'`**. Il file è un `.xlsx`, cioè uno zip: servono circa 50 righe con `node:zlib` (`inflateRawSync`), senza dipendenze. Il prototipo è in `prova_parser_xtrackers.mjs`.
   - I tag XML hanno il prefisso `x:`.
   - Il foglio è `sheet2.xml`.
   - In `fetch_indices.js`, `get(url, {}, true)` scarica già in binario.
2. **Una tabella ISIN → simbolo Yahoo**, per esempio `config/sxxp_isin.json`, nata da `risultati/isin_yahoo_sxxp.json`. Il file non ha ticker né borse affidabili: la colonna Exchange vale «-» in 148 righe su 607. Quindi **la logica del suffisso di `EXSA_SUFFIX` non basta**.
3. **Regole del parser:**
   - si tengono solo le righe con `Type of Security` = `Equities`;
   - si scartano le righe senza nome o con un peso sotto 10⁻⁶;
   - le righe con lo stesso simbolo si uniscono (i doppi francesi);
   - gli ISIN che la tabella marca `null` si scartano.
   - **Un ISIN che non è nella tabella non deve sparire in silenzio**. Va scritto un avviso (`::warning::` o Telegram) e si tiene l'ultima lista buona, oppure lo si salta solo se il peso totale degli ISIN sconosciuti è piccolo (per esempio meno dello 0,5% e al massimo 5 righe). Questa è una regola da decidere con l'utente.
4. **Limiti min e max:** la lista nuova ha 600 simboli, quindi **580-620 può restare**. `MIN_OVERLAP` 0,8 resta utile.
5. **La data delle posizioni non è nel file.** È solo sulla pagina, e la pagina si legge solo con JavaScript. Per questo `source` dovrebbe dire «posizioni Xtrackers scaricate il …» e non «dati al …».
6. A parte, se mai tornasse il file iShares: il parser EXSA dovrebbe scartare i ticker «-» e i codici delle righe provvisorie (KESK0BU0, `-.DE`, `-.HE`). Con la fonte nuova, KESK0BU0.HE esce da sola.

**Rischi:**
- Lavoro a mano a ogni revisione trimestrale: di solito qualche decina di ISIN nuovi o cambiati per azioni societarie (es. Roche ha un ISIN nuovo, CH1499059983).
  - Senza una ricerca automatica ISIN → simbolo (l'unica pratica è l'endpoint di ricerca di Yahoo, non documentato e quindi escluso), qualcuno deve aggiungere le righe nuove alla tabella, controllandole su Yahoo.
- Le posizioni del fondo non sono l'indice: ci sono fondi monetari, avanzi, spin-off e righe provvisorie. Nei giorni delle revisioni il fondo può essere sfasato di un giorno.
- DWS può rifare il sito come ha fatto iShares.
- Termini d'uso restrittivi (vedi sopra).

## 4. Il vecchio file iShares si trova altrove?

Non in una forma consentita.
- Il sito svizzero ha ancora il vecchio link di download, ma è un endpoint `.ajax`, escluso dalle regole del progetto.
- I nuovi siti (DE, UK) dichiarano un link `latest-holdings.csv` che oggi non funziona (404, e 400 «Unknown site: uk»).
- Se iShares lo ripara, l'URL documentato da riprovare è `https://www.ishares.com/de/privatanleger/de/produkte/251931/ishares-stoxx-europe-600-ucits-etf-de/latest-holdings.csv`. Il formato potrebbe essere cambiato.

## 5. Cosa resta incerto

- Se HBR.L sia davvero entrato nell'indice, e quando (non ho trovato l'avviso di STOXX).
- Se IVG.MI sia uscito dall'indice e quando: Yahoo lo quota ancora.
- Se SKF Vertevo B resti nell'indice dopo lo spin-off: per ora l'ho escluso.
- Quanto spesso DWS aggiorna il file. Il 01/12 la pagina diceva «Quelle: DWS 27.11.2026», quindi qualche giorno di ritardo, e il file non porta una data.
- Se i termini di DWS consentano di pubblicare i simboli che ne derivano: lo decide l'utente.

## File

- `xlsx_rows.py`: legge un `.xlsx` in Python, senza librerie.
- `meta_yahoo.mjs`: nome, valuta e ultimo prezzo su Yahoo per una lista di simboli (usa `scripts/lib/yahoo.js`).
- `abbina.py`: abbina gli ISIN Xtrackers ai simboli Yahoo per nome, più `manuale.json` (abbinamenti ed esclusioni decisi a mano).
- `confronto.py`: lista finale e confronto con SXXP.json. Scrive `risultati/confronto.json` e `risultati/confronto.txt`.
- `prova_parser_xtrackers.mjs`: secondo programma indipendente (Node, senza dipendenze), prototipo del parser.
- `link_pagina.cjs`, `bottoni_pagina.cjs`, `amundi_check.cjs`, `testo_pagina.cjs`: controlli con Playwright di link visibili, pulsanti e termini d'uso.
- `risultati/isin_yahoo_sxxp.json`: tabella ISIN → simbolo Yahoo (607 ISIN, di cui 4 esclusi), con il nome di Yahoo.
- `cache/`: file scaricati, non nel repository.

Per rifare tutto (da `ricerca/fonti-stoxx600/`):
```
curl -sL -A 'Mozilla/5.0' -o cache/dws/c_GBR.bin https://etf.dws.com/etfdata/export/GBR/ENG/excel/product/constituent/LU0328475792/
python3 -I xlsx_rows.py cache/dws/c_GBR.bin > cache/dws/rows_gbr.json
node meta_yahoo.mjs ../../data/index_members/SXXP.json cache/meta_sxxp_attuale.json
python3 -I abbina.py cache/dws/rows_gbr.json cache/meta_sxxp_attuale.json manuale.json cache/abbinamento.json
python3 -I confronto.py cache/abbinamento.json ../../data/index_members/SXXP.json cache/meta_finale.json risultati/confronto.json
node prova_parser_xtrackers.mjs cache/dws/c_GBR.bin cache/abbinamento.json
```
Prima di `confronto.py`, `meta_finale.json` si crea con `meta_yahoo.mjs` sulla lista nuova.
