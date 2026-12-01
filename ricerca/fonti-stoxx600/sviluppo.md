# STOXX Europe 600 dalla selection list di STOXX: piano della 1.14.1 (01/12/2026)

Decisione dell'utente (01/12/2026): la composizione dello STOXX Europe 600 si ricava dalla selection list pubblica mensile di STOXX (`slpublic_sxxp_AAAAMMGG.csv`, pagina «Selection lists» di stoxx.com, colonna `Index Membership` piena per i 600 membri), rielaborata in una lista di simboli Yahoo. Il file grezzo di STOXX **non va mai** nel repository: la pipeline lo scarica, ne ricava la lista e lo butta. Nella lista pubblicata restano solo simboli Yahoo, conteggi e la data della selection list. Il file iShares EXSA risponde 404 dal 12/11/2026 e si toglie.

Ricerca di partenza: `sintesi.md` (fonti esaminate) e `manuale/nota.md` (selection list, abbinamento RIC → Yahoo, procedura).

## Piano

1. **Pipeline** (`scripts/lib/members.js`, `scripts/fetch_indices.js`)
   - nuovo `kind: 'stoxx-sl'` per SXXP al posto di `'exsa'` (via `parseExsa`, `EXSA_SUFFIX` e l'indirizzo iShares: non funziona più);
   - `slCandidates(oggi)`: indirizzi pubblici `https://www.stoxx.com/documents/stoxxnet/Documents/Reports/STOXXSelectionList/<anno>/<Mese>/slpublic_sxxp_<AAAAMMGG>.csv` per i giorni 1-7 del mese corrente (fino a oggi) e del mese prima, dal più recente; si prende il primo che risponde con un CSV leggibile. Niente API interne;
   - `parseSelectionList(testo)`: righe con `Index Membership` piena, colonne `RIC` (e `ISIN` se un giorno c'è), data da `Creation_Date`;
   - `ricToYahoo(ric, eccezioni)`: prima la tabella `config/sxxp_ric_yahoo.json` (solo RIC → simbolo Yahoo), poi la regola della ricerca: suffisso tradotto (`.S` → `.SW`, `.I` → `.IR`, gli altri 15 uguali), lettera minuscola finale della classe → trattino e maiuscola (`SKFb.ST` → `SKF-B.ST`); un RIC con una borsa sconosciuta o con caratteri strani (`_p`) non si converte;
   - `stoxxList(…)`: membri non convertibili → avviso con il codice RIC; se sono più di 5 la lista è scartata e resta l'ultima buona; altrimenti si tengono gli altri. Limiti 580-620 e 80% in comune invariati (`checkList`);
   - simboli **nuovi** (non nell'ultima lista né nella tabella): controllo su Yahoo (chiusura negli ultimi 10 giorni); senza prezzi contano come non convertibili;
   - `source` della lista: «STOXX selection list del gg/mm/aaaa (membri), simboli Yahoo ricavati», più `slDate` (ISO). `nextList` riceve i campi in più;
   - selection list non scaricabile: si tiene l'ultima buona con l'avviso, come oggi.
2. **Tabella delle eccezioni**: `config/sxxp_ric_yahoo.json`, scritta da `manuale/tabella_eccezioni.mjs` a partire dall'abbinamento verificato del 02/11/2026 (`manuale/risultati/abbinamento_20261102.json`, in locale, che contiene già `abbinamenti_manuali.json`): solo i RIC dove la regola non dà il simbolo giusto. Nessun nome né altro dato di STOXX.
3. **Prima lista**: `manuale/prima_lista.mjs` lancia la funzione della pipeline in locale per SXXP, scrive il risultato in `manuale/risultati/` (solo simboli) e lo confronta con `manuale/risultati/sxxp_proposta_oggi.json` e con `data/index_members/SXXP.json`; prezzi recenti su Yahoo per tutti i simboli (`scripts/lib/yahoo.js`). `data/` non si committa.
4. **Test**: `test/members_stoxx.test.js` con un CSV finto scritto a mano (non una copia del file di STOXX): lettura dei membri, conversione, eccezioni, non convertibili, limiti, indirizzi candidati.
5. **App e documenti**: fonte della lista nel `title` della nota di Situazione (da `config/indices.json`, campo `source` di SXXP) e in `guida.html#fonti-idx`, con l'avvertenza dell'aggiornamento mensile (cambi straordinari fino a un mese di ritardo); README (fonti, tabella degli indici, nota della 1.14.1); `docs/sviluppo.md` (decisione dell'utente, procedura delle eccezioni, minori aperti); versione 1.14.1 in `js/version.js` e `version.json`.
6. **Controlli**: `npm test`; `ricerca/qa/browser/v1141.cjs` (vista Indici con lo STOXX 600: nota della fonte, console senza errori, la vista si apre; deve fallire sulla 1.14.0).

Commit sul ramo di sviluppo dopo ogni passo, mai `data/` né file di STOXX; niente pubblicazione su `main`.

## Esiti

(da completare)
