# STOXX Europe 600 dalla selection list di STOXX: piano della 1.14.1 (01/12/2026)

Decisione dell'utente (01/12/2026): la composizione dello STOXX Europe 600 si ricava dalla selection list pubblica mensile di STOXX (`slpublic_sxxp_AAAAMMGG.csv`, pagina «Selection lists» di stoxx.com, colonna `Index Membership` piena per i 600 membri), rielaborata in una lista di simboli Yahoo. Il file grezzo di STOXX **non va mai** nel repository: la pipeline lo scarica, ne ricava la lista e lo butta. Nella lista pubblicata restano solo simboli Yahoo, conteggi e la data della selection list. Il file iShares EXSA risponde 404 dal 12/11/2026 e si toglie.

Ricerca di partenza: `sintesi.md` (fonti esaminate) e `manuale/nota.md` (selection list, abbinamento RIC → Yahoo, procedura).

## Piano

1. **Pipeline** (`scripts/lib/members.js`, `scripts/fetch_indices.js`)
   - nuovo `kind: 'stoxx-sl'` per SXXP al posto di `'exsa'` (via `parseExsa`, `EXSA_SUFFIX` e l'indirizzo iShares: non funziona più);
   - `slCandidates(oggi)`: indirizzi pubblici `https://www.stoxx.com/documents/stoxxnet/Documents/Reports/STOXXSelectionList/<anno>/<Mese>/slpublic_sxxp_<AAAAMMGG>.csv` per i giorni 1-7 del mese corrente (fino a oggi) e del mese prima, dal più recente; si prende il primo che risponde con un CSV leggibile. Niente API interne; (dopo il controllo: giorni feriali fino al 12 e primo CSV con i membri segnati, vedi «Correzioni dopo il controllo indipendente»)
   - `parseSelectionList(testo)`: righe con `Index Membership` piena, colonne `RIC` (e `ISIN` se un giorno c'è), data da `Creation_Date`;
   - `ricToYahoo(ric, eccezioni)`: prima la tabella `config/sxxp_ric_yahoo.json` (solo RIC → simbolo Yahoo), poi la regola della ricerca: suffisso tradotto (`.S` → `.SW`, `.I` → `.IR`, gli altri 15 uguali), lettera minuscola finale della classe → trattino e maiuscola (`SKFb.ST` → `SKF-B.ST`); un RIC con una borsa sconosciuta o con caratteri strani (`_p`) non si converte;
   - `stoxxList(…)`: membri non convertibili → avviso con il codice RIC; se sono più di 5 la lista è scartata e resta l'ultima buona; altrimenti si tengono gli altri. Limiti 580-620 e 80% in comune invariati (`checkList`);
   - simboli **nuovi** (non nell'ultima lista né nella tabella): controllo su Yahoo (chiusura negli ultimi 10 giorni); senza prezzi contano come non convertibili;
   - `source` della lista: «STOXX selection list del gg/mm/aaaa (membri), simboli Yahoo ricavati», più `slDate` (ISO). `nextList` riceve i campi in più;
   - selection list non scaricabile: si tiene l'ultima buona con l'avviso, come oggi.
2. **Tabella delle eccezioni**: `config/sxxp_ric_yahoo.json`, scritta da `manuale/tabella_eccezioni.mjs` a partire dall'abbinamento verificato del 02/11/2026 (`manuale/risultati/abbinamento_20261102.json`, in locale, che contiene già `abbinamenti_manuali.json`): solo i RIC dove la regola non dà il simbolo giusto. Nessun nome né altro dato di STOXX.
3. **Prima lista**: `manuale/prima_lista.mjs` lancia la funzione della pipeline in locale per SXXP, scrive il risultato in `manuale/risultati/` (solo simboli) e lo confronta con `manuale/risultati/sxxp_proposta_oggi.json` e con `data/index_members/SXXP.json`; prezzi recenti su Yahoo per tutti i simboli (`scripts/lib/yahoo.js`). `data/` non si committa.
4. **Test**: `test/members_stoxx.test.js` con un CSV finto scritto a mano (non una copia del file di STOXX): lettura dei membri, conversione, eccezioni, non convertibili, limiti, indirizzi candidati.
5. **App e documenti**: fonte della lista nel `title` della nota di Situazione (da `config/indices.json`, campo `source` di SXXP) e in `guida.html#fonti-idx`, con l'avvertenza dell'aggiornamento mensile (cambi straordinari fino a un mese di ritardo; corretta dopo il controllo: 8 volte l'anno, fino a circa due mesi); README (fonti, tabella degli indici, nota della 1.14.1); `docs/sviluppo.md` (decisione dell'utente, procedura delle eccezioni, minori aperti); versione 1.14.1 in `js/version.js` e `version.json`.
6. **Controlli**: `npm test`; `ricerca/qa/browser/v1141.cjs` (vista Indici con lo STOXX 600: nota della fonte, console senza errori, la vista si apre; deve fallire sulla 1.14.0).

Commit sul ramo di sviluppo dopo ogni passo, mai `data/` né file di STOXX; niente pubblicazione su `main`.

## Esiti (01/12/2026)

**Tabella delle eccezioni** (`manuale/tabella_eccezioni.mjs` sull'abbinamento del 02/11/2026): dei 600 membri, 387 si convertono con la regola e 213 vanno in `config/sxxp_ric_yahoo.json` (comprese le 4 righe di `abbinamenti_manuali.json`); 213 simboli diversi.

**Prima lista** (`manuale/prima_lista.mjs 2026-12-01`, risultato in `manuale/risultati/prima_lista.txt` e `.json`; ripetuta con `loadMembers('SXXP')` di `scripts/fetch_indices.js`, stesso esito, senza scrivere `data/`):
- selection list trovata: 02/11/2026 (quella di dicembre, `…/2026/December/slpublic_sxxp_20261201.csv`, alle 11 UTC del 01/12 risponde 404); 600 membri, 600 simboli, 0 non convertiti, nessun problema per `checkList` (580-620, 80% in comune);
- contro `data/index_members/SXXP.json` (602, asOf 12/11/2026): **escono IVG.MI e KESK0BU0.HE**, non entra nessuno. IVG.MI: Iveco, «to be deleted» il 27/10, non è più nella selection list del 02/11 (era nel file iShares perché il fondo teneva le azioni). KESK0BU0.HE: codice di una riga provvisoria del file iShares («KESKO OYJ INTERIM»), Yahoo 404; Kesko B (KESKOB.HE) è già nella lista;
- contro `manuale/risultati/sxxp_proposta_oggi.json` (600): la pipeline ha **REC.MI al posto di HBR.L**. La proposta applicava a mano il cambio annunciato il 16/11 (Recordati fuori, Harbour Energy dentro, dedotto dalla regola della guida STOXX); la selection list del 02/11 ha ancora Recordati tra i membri e Harbour come primo non membro. Atteso: REC.MI esce e (se la deduzione è giusta) HBR.L entra, da soli, con la selection list di **gennaio** (attesa intorno al 04/01/2027), perché quella di dicembre, mese di revisione, non segna i membri (controllo indipendente, R1);
- prezzi su Yahoo (`fetchDaily`, 1 mese): 599 simboli con l'ultima chiusura al 30/11/2026; **REC.MI ferma al 24/11/2026** (revocata da Borsa Italiana dal 24/11). Nella breadth REC.MI esce dal conteggio dopo 5 giorni senza prezzi (`countDay`); la copertura mostra 599 su 600.

**Test**: `test/members_stoxx.test.js`, 9 test (CSV finto scritto a mano); `npm test` 223 su 223.

**Browser** (`ricerca/qa/browser/v1141.cjs`, server `gzserve.mjs` sulla cartella di lavoro con i dati di oggi): 109 controlli su 109 a 1440, 1280, 390 e 360 px, chiaro e scuro, più la guida; sulla 1.14.0 (commit 79c20c2, 1440 e 390) 24 falliti su 53, come deve. Regressione: `v1130.cjs` 1.354 su 1.354; `v1140.cjs` 209 su 211, i 2 falliti sono solo il controllo del numero di versione (si aspetta 1.14.0). Immagini in `ricerca/qa/1.14.1/shots/`.

**Controlli fatti da me, non da agenti indipendenti.** Il confronto con la proposta della ricerca è un secondo percorso solo in parte: la tabella delle eccezioni viene dallo stesso abbinamento per nome della ricerca (`abbina_ric.py`), mentre i 387 simboli della regola sono confermati da quell'abbinamento in modo indipendente.

## Correzioni dopo il controllo indipendente (01/12/2026)

Rapporto: `ricerca/qa/1.14.1/controllo/rapporto.md` (NO-GO solo per i testi).

- **R1, testi**: nei mesi di revisione (marzo, giugno, settembre, dicembre) la selection list ha `Index Membership` vuota in tutte le righe (4 file su 4 da dicembre 2025 a settembre 2026; ricontrollato con `parseSelectionList` sugli 11 file scaricati dal controllo, fuori dal repository: 600 membri in ottobre 2025, gennaio, febbraio, aprile, luglio, ottobre e novembre 2026, 0 a dicembre 2025, marzo, giugno e settembre 2026, 0 righe saltate). La lista cambia quindi 8 volte l'anno, la revisione arriva circa due settimane dopo l'entrata in vigore, i cambi straordinari con fino a circa due mesi di ritardo, e REC.MI/HBR.L cambiano solo con la selection list di gennaio. Corretti `config/indices.json`, `guida.html#fonti-idx`, `js/version.js`, README (nota 1.14.1 e Architettura), `docs/sviluppo.md`, questo file e `ricerca/qa/browser/v1141.cjs`.
- **R3**: numeri della simulazione delle revisioni passate (da 3 a 12 membri nuovi non convertiti a revisione, soprattutto `r` greci e `n` tedeschi) scritti nella procedura di `docs/sviluppo.md` §9. Regola non cambiata.
- **R4**: un file scaricato ma senza membri segnati o illeggibile si salta con l'avviso «selection list del … senza membri segnati (mese di revisione): uso quella del …» (o «illeggibile …»); se nessun file ha i membri, l'errore lo dice invece di «non trovata».
- **R5**: CSV letto con i campi tra virgolette (`;` e `""` dentro); una riga con un numero di campi diverso dall'intestazione si salta con un avviso.
- **R6**: avviso se i membri segnati non sono 600 (`members` in `SOURCES.SXXP`).
- **R7**: giorni feriali fino al 12 di due mesi, al massimo 20 richieste (`SL_MAX_TRIES`, verificato nel test su ogni giorno di due anni).
- **R2** (file grezzi di STOXX nella storia del ramo): decide l'utente, non toccato.

Esiti dopo le correzioni: `npm test` 226 su 226 (`test/members_stoxx.test.js` 12 test, 3 nuovi: mese di revisione e file illeggibile, membri attesi, virgolette e righe troncate); `v1141.cjs` 163 su 163 sulla 1.14.1 corretta (tutte le larghezze e i temi, più la guida), 43 falliti su 87 sulla 1.14.0 e 22 falliti su 49 sulla prima stesura della 1.14.1 (`1b4c940`, 1440 px), come deve; regressione `v1140.cjs` 211 su 211 e `v1130.cjs` 1.354 su 1.354. Prova reale di `loadMembers('SXXP')` dopo le correzioni: stessa lista di prima (selection list del 02/11/2026, 600 simboli, −IVG.MI −KESK0BU0.HE), nessun avviso.
