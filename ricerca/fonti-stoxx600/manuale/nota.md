# STOXX Europe 600 aggiornato a mano dalle fonti di STOXX (ricerca del 01/12/2026)

Questa è una fase di ricerca: l'app, la pipeline, `config/` e `data/` non sono stati toccati.

Strada scelta dall'utente (B): la lista dell'app (`data/index_members/SXXP.json`, 602 simboli) resta quella di oggi e si corregge a mano a ogni cambio annunciato da STOXX. Non ho usato i file di iShares né di DWS/Xtrackers. Yahoo l'ho usato solo per controllare i prezzi, con `scripts/lib/yahoo.js`.

## In breve

- **STOXX ha una fonte pubblica migliore degli avvisi**: la **selection list pubblica** dello STOXX Europe 600, cioè il file `slpublic_sxxp_AAAAMMGG.csv`. Esce ogni mese, il primo giorno di borsa del mese, sulla pagina «Selection lists».
  - Ha 1.725 righe e la colonna `Index Membership`: Large, Mid o Small per i **600 membri**, vuota per gli altri.
  - Ha anche il codice RIC, il nome e la posizione in classifica (*rank*).
  - STOXX scrive che l'accesso ai file «slpublic» è libero. Ma attenzione ai termini d'uso: vedi il punto 7.
- **La lista dell'app coincide con i membri della selection list del 02/11/2026**, a parte 2 simboli in più: IVG.MI e KESK0BU0.HE. Ho abbinato tutti i 600 membri ai 600 simboli Yahoo e ogni simbolo compare una sola volta. Quindi la lista non è «al 14/10», come dice `source`: riflette i membri di fine ottobre.
- **Cambi da fare oggi:** fuori **IVG.MI** (Iveco), **REC.MI** (Recordati) e **KESK0BU0.HE** (simbolo sbagliato); dentro **HBR.L** (Harbour Energy). Il risultato è **600 simboli**, tutti con prezzi su Yahoo al 01/12/2026.
- **Revisione di dicembre:** STOXX non l'ha ancora annunciata (controllato alle 11 UTC del 01/12). Negli anni passati l'annuncio è uscito il primo giorno di borsa del mese della revisione: 01/12/2025, 02/03, 01/06 e 01/09/2026. Quindi è atteso **stasera (01/12) o domani**, con efficacia **lunedì 21/12/2026**, all'apertura dopo il terzo venerdì (18/12). Per ora la lista (b) non si può fare: va presa dall'annuncio con la procedura del punto 6.

## 1. Cambi dello STOXX Europe 600 da ottobre a oggi

Fonti:
- `IU` = pagina pubblica «Index updates», https://www.stoxx.com/web/stoxxcom/index-updates. Ho cercato nell'archivio con il modulo della pagina (`cerca_index_updates.cjs`, `archivio_mese.cjs`); i titoli di ottobre e novembre sono in `risultati/index_updates_ott_nov_2026.txt`. I PDF dei singoli avvisi richiedono il login: si legge solo il titolo, quindi **il sostituto e la data di efficacia non sono pubblici**.
- `SL10` = https://www.stoxx.com/documents/stoxxnet/Documents/Reports/STOXXSelectionList/2026/October/slpublic_sxxp_20261001.csv
- `SL11` = https://www.stoxx.com/documents/stoxxnet/Documents/Reports/STOXXSelectionList/2026/November/slpublic_sxxp_20261102.csv
- `Guida` = guida dei metodi STOXX, novembre 2026, https://www.stoxx.com/document/Indices/Common/Indexguide/stoxx_index_guide.pdf, sezione 7.1.3 (STOXX Benchmark Indices). Dice: «a deleted stock is replaced by the highest ranked non-component on the selection list». Per gli spin-off: uno spin-off entra solo se «lies within the upper buffer on the latest selection list». Per lo STOXX Europe 600 il buffer superiore è 550.

### Cambi dopo la selection list del 02/11/2026: da applicare alla lista dell'app

| Annuncio | Efficacia | Esce | Entra | Stato | Fonte |
|---|---|---|---|---|---|
| 16/11/2026, «RECORDATI to be deleted» | non pubblica. Borsa Italiana ha sospeso Recordati il 20 e il 23/11 e l'ha revocata dal 24/11 (avviso dell'offerente del 13/11, riportato da [soldionline](https://www.soldionline.it/?p=183429)); su Yahoo l'ultimo prezzo di REC.MI è del 24/11 | **REC.MI** | **HBR.L** (Harbour Energy, GBp) | **dedotto dalla regola** | IU; SL11, dove HARBOUR ENERGY (HBR.L) è il primo non membro, al posto 494; il secondo è PGE, al posto 509; Guida 7.1.3 |
| 23/11/2026, «SKF B spins off SKF VERTEVO B» (e «SKF A spins off SKF VERTEVO A») | stacco il 26/11/2026, prima seduta di SKF Vertevo il 01/12/2026 ([annuncio SKF](https://macaubusiness.com/record-date-for-distribution-of-skf-vertevo-and-publication-of-listing-prospectus/)) | — | (SKFVER-B.ST) | **non applicato**: probabilmente un membro solo per pochi giorni | IU; Guida 7.1.3. SKFVER-B.ST su Yahoo vale 60,15 SEK il 01/12: circa 5-6 miliardi di corone in tutto, molto sotto la soglia del 550° posto. Come TK Accelis e Wisa in ottobre (vedi sotto), dovrebbe uscire subito. SKF B (SKF-B.ST) resta |

Nient'altro nei titoli di «Index updates» dal 02/11 al 30/11 tocca un membro dello STOXX Europe 600. Ho confrontato i nomi di tutti gli avvisi «to be deleted», «spins off» e «changes …» con la SL11 (`risultati/index_updates_ott_nov_2026.txt`):
- OCI, Fnac Darty, AKVA, Cadeler, Hammer Metals, PolyPeptide sono società non membri;
- Delivery Hero cambia solo il flottante.

### Cambi tra il 01/10 e il 02/11/2026: la lista dell'app li ha già, tranne Iveco

Membri in SL10 ma non in SL11: Beazley, Schroders, Telecom Italia, Iveco. Membri in SL11 ma non in SL10: Tecan, B&M European Value Retail, Hill & Smith, Vontobel.

| Annuncio | Efficacia | Esce | Entra | Nella lista dell'app? | Fonte |
|---|---|---|---|---|---|
| 28/09/2026, «BEAZLEY to be deleted» e «SCHRODERS to be deleted» | prima del 02/11; la lista iShares li ha tolti il 17/10 | BEZ.L, SDR.L | non pubblico: tra BME.L, HILS.L e VONN.SW | sì, già fatto | IU (ricerca per nome); SL10 → SL11 |
| nessun avviso trovato con «TELECOM ITALIA» | prima del 02/11 (in SL10 era membro, al posto 407; in SL11 non c'è più) | TIT.MI | non pubblico | sì, già fatto: TIT.MI non è nella lista | SL10 → SL11. **Perché sia uscita non l'ho trovato** |
| 23/10/2026, «THYSSENKRUPP spins off TK ACCELIS GROUP» | temporaneo: iShares ha tenuto TKCC.DE dal 29/10 al 04/11 | — | — | sì, non c'è | IU; non è in SL11 |
| **27/10/2026, «IVECO GROUP to be deleted»** | entro il 02/11: Iveco non è nella SL11, nemmeno tra i non membri. Su Yahoo IVG.MI tratta ancora (14,37 € il 01/12): la Dutch squeeze-out di Tata non è ancora fatta | **IVG.MI** | probabilmente **TECN.SW** (Tecan): è il primo non membro della SL10, al posto 505, e iShares l'ha aggiunto il 30/10 | **no: IVG.MI è ancora nella lista e va tolto**. TECN.SW c'è già | IU; SL10, SL11; Guida 7.1.3 |
| 28/10/2026, «UPM KYMMENE spins off WISA GROUP» | temporaneo: iShares ha tenuto WISA.HE dal 03/11 al 10/11 | — | — | sì, non c'è | IU; non è in SL11 |

La domanda partiva dall'idea che IVG.MI fosse Italgas. In realtà **IVG.MI è Iveco Group**. Italgas è **IG.MI**: è ancora membro (Mid, al posto 363 in SL11) e resta nella lista.

## 2. Kesko

- Nell'indice c'è solo la **classe B**. In SL11: `KESKOB.HE`, KESKO, Mid, al posto 315. La classe A non c'è.
- Il simbolo Yahoo giusto è **KESKOB.HE**: Kesko Corporation B, EUR, Helsinki, 25,06 € il 01/12/2026. È **già nella lista**.
- **KESK0BU0.HE va solo tolto, senza sostituti.** È il codice di una riga provvisoria del file iShares («KESKO OYJ INTERIM»): su Yahoo risponde 404.
- KESKOA.HE (classe A) esiste su Yahoo (24,55 €), ma non è nell'indice.

## 3. Liste proposte

**(a) Valida oggi (01/12/2026): `risultati/sxxp_proposta_oggi.json`, 600 simboli.**
- È la lista di oggi (`SXXP.json`) **meno IVG.MI, KESK0BU0.HE e REC.MI, più HBR.L**. 599 simboli sono in comune.
- I suffissi sono quelli della lista di oggi (.L, .SW, .ST, .MI, …). Su 17 borse, il numero di simboli per borsa coincide con la SL11, corretta per Recordati → Harbour (MI −1, L +1).
- Controllo dei prezzi su Yahoo (`../meta_yahoo.mjs` + `controlla_yahoo.py`): **600 su 600 con prezzi, ultima seduta 01/12/2026 per tutti, 0 errori**.
  - Le valute sono coerenti con la borsa: EUR 298, GBp 126, CHF 61, SEK 50, DKK 23, NOK 22, PLN 18 e USD 2. I due in USD sono CPG.L e IHG.L, già nella lista di oggi: Yahoo li quota in dollari.
  - Simbolo nuovo HBR.L: Harbour Energy plc, GBp, LSE, 264,78 il 01/12/2026.

**(b) Valida dopo la revisione di dicembre (dal 21/12/2026): non ancora disponibile.** Fino all'annuncio è uguale alla (a). Quando esce, si applica il punto 6.

**Perché la lista di oggi ha 602 simboli e non 600.** Non per le doppie classi di azioni: nella lista ogni società compare una sola volta. I 600 membri della SL11 corrispondono a 600 simboli diversi. I 2 in più sono:
- **IVG.MI**: Iveco, già uscita dall'indice. Il fondo iShares la teneva ancora, perché le azioni erano nell'offerta di Tata.
- **KESK0BU0.HE**: la riga provvisoria di Kesko.

Recordati invece era ancora membro al 02/11: è uscita dopo e va sostituita da Harbour. Così si torna a **600**, che è il numero fisso di membri dello STOXX Europe 600.

**Sulla data della lista.** `source` dice «dati al 14/10/2026». Però il registro `changes` di SXXP.json mostra che il file iShares è cambiato quasi ogni giorno fino al 10/11. Il confronto con la SL11 lo conferma: i membri sono quelli di fine ottobre. La data «14/10» del file iShares era quindi vecchia.

## 4. Controlli

- **Abbinamento RIC → Yahoo** (`abbina_ric.py`):
  - per nome e per codice, a coppie, partendo dal punteggio più alto, con ogni simbolo usato una volta sola;
  - 4 abbinamenti fatti a mano, in `abbinamenti_manuali.json`, perché il nome STOXX è troppo corto: BMW, IAG, K+S, WDP;
  - risultato: 600 membri → 600 simboli diversi, 0 doppioni;
  - restano fuori solo IVG.MI e KESK0BU0.HE;
  - ho riletto a mano i 256 abbinamenti in cui il codice RIC non coincide con il simbolo Yahoo (es. AXAF.PA → CS.PA, SGEF.PA → DG.PA, NBGr.AT → ETE.AT): **tutti giusti**.
- **Borse:** tutti i 600 simboli abbinati hanno lo stesso suffisso di borsa del RIC. I conteggi per borsa coincidono.
- **Confronto indipendente:** la ricerca precedente (`../sintesi.md`) aveva trovato le stesse differenze per un'altra strada, dal file Xtrackers: +HBR.L, −IVG.MI, −REC.MI, −KESK0BU0.HE. Quel file qui non l'ho usato, né come fonte né come input. Le due strade arrivano allo stesso risultato.
- **Prezzi:** controllati su Yahoo per tutti i 600 simboli della lista proposta, non su un campione.

## 5. Cosa resta incerto

1. **Sostituto di Recordati.** HBR.L viene dalla regola della guida STOXX e dalla SL11. Il testo dell'avviso del 16/11 richiede il login. Si conferma con la selection list di dicembre: Harbour deve essere membro e Recordati non deve esserci più.
2. **Date di efficacia** di Iveco e Recordati: non sono pubbliche. Iveco è uscita entro il 02/11. Recordati con ogni probabilità prima della sospensione del 20/11.
3. **SKF Vertevo B**: forse è nell'indice per pochi giorni dal 26/11. Non l'ho aggiunta. Se STOXX la tenesse (molto improbabile per la regola dei 550), andrebbe aggiunta come SKFVER-B.ST, che su Yahoo ha prezzi dal 01/12.
4. **Chi ha sostituito Beazley, Schroders e Telecom Italia**, e perché Telecom Italia è uscita: non l'ho trovato. Non cambia la lista, che ha già i membri giusti al 02/11.
5. **Revisione di dicembre**: non ancora annunciata.
6. **Termini d'uso di STOXX**: vedi il punto 7. Decide l'utente.

## 6. Procedura a mano, a ogni revisione e a ogni cambio

**Quando**
- **Revisione trimestrale** (marzo, giugno, settembre, dicembre):
  - l'annuncio esce il primo giorno di borsa del mese della revisione, di solito la sera;
  - l'efficacia è all'apertura del lunedì dopo il terzo venerdì del mese.
  - Prossime date: dicembre 2026 (efficacia 21/12), poi marzo 2027 (annuncio intorno al 01/03, efficacia lunedì 22/03/2027).
- **Una volta al mese**, il primo o il secondo giorno di borsa: esce la nuova selection list pubblica. È il controllo completo.
- **Cambi straordinari** (offerte, fusioni, revoche, spin-off): in qualsiasi momento. Basta guardare «Index updates» una volta a settimana, o la selection list a inizio mese.

**Dove guardare** (pagine pubbliche, con un browser normale)
1. Comunicato stampa della revisione. L'indirizzo è del tipo `https://stoxx.com/stoxx-europe-600-index-composition-changes-<mese>-<giorno>-<anno>/` (es. `…-sep-01-2026/`, `…-dec-1-2025/`) e lo si trova anche in https://stoxx.com/post-type/press-releases/. Elenca entrate e uscite con nome, paese e RIC.
2. PDF «STOXX Changes composition of STOXX Supersector Indices effective on …», in «Index updates», con un link pubblico. Esce il giorno dell'annuncio, più un aggiornamento il venerdì prima dell'efficacia, per esempio 01/09 e 12/09/2026. Per ogni cambio ha l'ISIN, utile a trovare il simbolo Yahoo. Le righe «STOXX Europe 600 <supersettore>» sono quelle dell'indice.
3. Selection list pubblica: https://www.stoxx.com/web/stoxxcom/selection-lists. Si scelgono i mesi, si scrive `SXXP` nel campo dei simboli e si preme «Go» (`selection_lists.cjs` fa lo stesso). Il file è `slpublic_sxxp_AAAAMMGG.csv`. I membri sono le righe con `Index Membership` piena: devono essere 600.
4. «Index updates»: https://www.stoxx.com/web/stoxxcom/index-updates. Si cercano i titoli «<SOCIETÀ> to be deleted» e «<SOCIETÀ> spins off …» delle società nella lista. Il campo di ricerca dell'archivio accetta un nome (`cerca_index_updates.cjs`).

**Come aggiornare** (da `ricerca/fonti-stoxx600/manuale/`)
1. Scaricare la selection list nuova in `cache/sl/` e lanciare:
   `python3 -I abbina_ric.py cache/sl/slpublic_sxxp_AAAAMMGG.csv ../cache/meta_sxxp_attuale.json abbinamenti_manuali.json risultati/abbinamento_AAAAMMGG.json`
   (`meta_sxxp_attuale.json` va rifatto prima con `node ../meta_yahoo.mjs ../../../data/index_members/SXXP.json ../cache/meta_sxxp_attuale.json`.)
2. Leggere `simboli_app_senza_membro_stoxx` (chi esce) e `da_controllare` (i membri nuovi, che non hanno un simbolo nella lista dell'app: chi entra).
3. Per ogni membro nuovo, trovare il simbolo Yahoo:
   - RIC → Yahoo: il suffisso si traduce (`.S` → `.SW`, `.I` → `.IR`, gli altri restano uguali). La lettera minuscola della classe diventa un trattino (`SKFb.ST` → `SKF-B.ST`). Le azioni privilegiate tedesche `_p.DE` hanno di solito un 3 finale (`VOWG_p.DE` → `VOW3.DE`). Il prefisso spesso non coincide: va controllato sul nome.
   - Verificare su Yahoo con `node ../meta_yahoo.mjs lista.json uscita.json`: il nome deve essere quello della società, la valuta quella della borsa, e l'ultima seduta di ieri o di oggi. Se il nome non basta, controllare con l'ISIN del PDF «Supersector».
   - Aggiungere a `abbinamenti_manuali.json` i casi decisi a mano e rilanciare finché `da_controllare` contiene solo casi già controllati.
4. Scrivere in `cambi.json` i cambi annunciati dopo la data della selection list (annuncio, efficacia, esce, entra, stato, fonte). Poi:
   `python3 -I lista_proposta.py risultati/abbinamento_AAAAMMGG.json cambi.json ../../../data/index_members/SXXP.json risultati/sxxp_proposta_oggi.json`
   Il risultato deve dare **600** membri.
5. Controllare i prezzi: `node ../meta_yahoo.mjs risultati/sxxp_proposta_oggi.json risultati/yahoo_proposta_oggi.json` e `python3 -I controlla_yahoo.py risultati/yahoo_proposta_oggi.json <data di 3 giorni prima>`. Non devono esserci errori né prezzi fermi.
6. Per una revisione, confrontare la lista con il comunicato stampa: le entrate e le uscite del comunicato devono essere esattamente le differenze trovate.
7. Solo dopo, e con il sì dell'utente, si cambia `data/index_members/SXXP.json` (fuori da questa fase di ricerca).

**Regole utili** (Guida 7.1.3)
- Il numero dei membri resta 600.
- Un'uscita straordinaria è sostituita dal primo non membro della selection list in vigore.
- Uno spin-off resta solo se è entro le prime 550 posizioni; di solito esce dopo pochi giorni.
- Nel mese della revisione il sostituto si sceglie tenendo conto del rapporto di revisione (sezione 5.17).

## 7. Termini d'uso di STOXX (da decidere con l'utente)

Le «STOXX Conditions of Use» (https://stoxx.com/legal/stoxx-conditions-of-use/, sezioni 3.1 e 3.2) sono **restrittive come quelle di iShares e DWS**, anche per i dati pubblici:
- «your access to and use of the Data is strictly view-only. You may view the Data on screen for your own internal information and reference purposes only, and on a non-commercial basis. In particular, you must not (i) download, save, print, copy or redistribute the Data; […] (iii) modify the Data or create any derivative work […]»
- «The fact that Unrestricted Data is publicly available does not grant you any license to copy, redistribute or commercially exploit it.»

Cosa ne segue:
- Leggere la pagina e scrivere a mano i cambi è l'uso più vicino al «view-only».
- Ma anche l'elenco dei simboli pubblicato dall'app è un dato derivato. **Lo decide l'utente.**
- In questa ricerca ho salvato in `cache/` le due selection list (CSV), la guida dei metodi (PDF) e alcune pagine HTML. Consiglio di **non metterle nel repository**: `manuale/cache/` non è in `.gitignore`, a differenza di `fonti-stoxx600/cache/`. Si possono anche cancellare.
- Anche `risultati/abbinamento_20261102.json` contiene i nomi e i RIC della selection list: va valutato prima di un commit.

## File

- `cerca_index_updates.cjs`: cerca una parola nell'archivio di «Index updates» usando il modulo della pagina (Playwright).
- `archivio_mese.cjs`: elenca i titoli di «Index updates» di un intervallo di mesi, sfogliando le pagine.
- `selection_lists.cjs`: trova i file `slpublic_sxxp_*.csv` dalla pagina «Selection lists».
- `abbina_ric.py` + `abbinamenti_manuali.json`: membri della selection list → simboli Yahoo della lista dell'app.
- `cambi.json`: cambi annunciati dopo la selection list, con stato e fonte.
- `lista_proposta.py`: lista proposta e confronto con SXXP.json.
- `controlla_yahoo.py`: errori, prezzi fermi e valute su Yahoo.
- `risultati/abbinamento_20261102.json`: abbinamento dei 600 membri al 02/11/2026.
- `risultati/sxxp_proposta_oggi.json`: **lista (a), 600 simboli**.
- `risultati/yahoo_proposta_oggi.json`: nome, valuta e ultimo prezzo Yahoo dei 600 simboli, al 01/12/2026.
- `risultati/index_updates_ott_nov_2026.txt`, `risultati/index_updates_ricerche.txt`: titoli e ricerche di «Index updates».
- `cache/`: file scaricati (da non mettere nel repository, vedi il punto 7).

Per rifare tutto, con `NODE_PATH=/opt/node-tools/node_modules` per gli script Playwright:
```
node selection_lists.cjs "October 2026" "December 2026" SXXP        # link ai CSV
curl -sL -o cache/sl/slpublic_sxxp_20261102.csv https://www.stoxx.com/documents/stoxxnet/Documents/Reports/STOXXSelectionList/2026/November/slpublic_sxxp_20261102.csv
python3 -I abbina_ric.py cache/sl/slpublic_sxxp_20261102.csv ../cache/meta_sxxp_attuale.json abbinamenti_manuali.json risultati/abbinamento_20261102.json
python3 -I lista_proposta.py risultati/abbinamento_20261102.json cambi.json ../../../data/index_members/SXXP.json risultati/sxxp_proposta_oggi.json
node ../meta_yahoo.mjs risultati/sxxp_proposta_oggi.json risultati/yahoo_proposta_oggi.json
python3 -I controlla_yahoo.py risultati/yahoo_proposta_oggi.json 2026-11-27
node cerca_index_updates.cjs RECORDATI IVECO SKF KESKO
node archivio_mese.cjs "October 2026" "October 2026"
```
