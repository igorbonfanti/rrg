# QA usabilità 1.14.0 (crack spread 3-2-1 nella vista 0): controllo indipendente

- Versione provata: commit `c159b47` (1.14.0). Confronto: `origin/main` `4caf27e` (1.13.1).
- Server: worktree `/tmp/qa-u14` (porta 8841) con `node scripts/fetch_ath.js` eseguito il 01/12/2026 (crack al 30/11/2026: 36,80 $/barile) e worktree `/tmp/qa-u13` (porta 8842). Per il confronto con la 1.13.1 tutte e due le versioni ricevono gli stessi `data/ath.json` e `data/ath_history.json` (route di Playwright). Worktree e server rimossi alla fine.
- Playwright con `sm.introSeen='true'` e `antigravity-theme` scuro o chiaro prima del caricamento. Computer 1440×900, 1280×800, 1024×768; telefono 390×844 e 360×740 (`isMobile`, `hasTouch`), 768×1024 con il tocco, più la rotazione 390→844.
- Script, uscite (`*-output.txt`, `*-esito.json`) e immagini (`shots/`) sono in questa cartella. Si lanciano con `NODE_PATH=$(npm root -g) node <script>.cjs` (indirizzi e percorsi nelle variabili in testa a ogni script). Lo script dell'autore (`ricerca/qa/browser/v1140.cjs`) l'ho letto, non usato.
- Nota: durante il controllo il ramo è andato avanti a `d6e2876` (poi `a53a64e`). Cambiano solo testi (riquadro «i», guida) e la pipeline, non `js/` né `css/`: i rilievi D1–D3 e M1–M4 valgono anche lì. Il testo nuovo del «i» non l'ho fotografato.

## Verdetto: **GO**, con D1–D3 da correggere prima di pubblicare (sono piccoli e tutti in `js/ath-view.js` o `css/style.css`)

Nessun bloccante. I numeri del riquadro coincidono con `data/ath.json` (e il valore con le tre chiusure del file: 14 × (2 × 2,4342 + 3,6458) − 82,4 = 36,80) a tutte le larghezze e nei due temi, con virgola e meno tipografico. Il minigrafico ha gli estremi giusti. Niente scorrimento orizzontale, niente testo tagliato e console pulita. La vista 0 funziona come nella 1.13.1: tabella, ordinamento, dettaglio, grafico, profilo dei volumi, zoom con Esc e linea del tempo sono identici. Con il dato mancante il riquadro lo dice senza errori. I testi dicono future, solo riferimento e nessun anticipo nel backtest, senza parole da segnale.
Il punto debole è il riquadro dei valori del minigrafico. Copre le date e le etichette (D1), al telefono non segue il dito (D2) e la prima e l'ultima seduta si prendono solo in una striscia di 1–2 px (D3).

## Tabella dei controlli

| # | Controllo | Come | Esito |
|---|---|---|---|
| 1.1 | Valore, data, percentile, distanza dal massimo dei 12 mesi, variazione a 3 mesi uguali al file | `u1-riquadro.cjs`, 6 larghezze × 2 temi; formati ricalcolati nello script | ✅ «36,80 $/barile», «al 30/11/2026», «93,8° percentile della storia dal 01/11/2000», «−51,1% dal massimo dei 12 mesi (75,31 $ il 28/08/2026)», «3 mesi: −36,61 $ (−49,9%) dal 31/08/2026» |
| 1.2 | Coerenza del file | `u1`: serie decodificata nello script; last dalle tre gambe; max12, distPct e chg3m ricalcolati dalla serie | ✅ |
| 1.3 | Formati italiani | `u1`: nessun «-» ASCII davanti a cifre e nessun punto decimale in valore, dati, etichette e riquadro dei valori | ✅ meno U+2212, virgola |
| 1.4 | Minigrafico: 251 punti (uno per seduta), primo e ultimo punto, cerchio sul massimo dei 12 mesi (28/08/2026), punto sull'ultima seduta, etichette alto/basso = 75,31 $ e 19,65 $, date agli estremi allineate ai punti | `u1`, posizioni a schermo da `getScreenCTM` | ✅ in tutte le 12 combinazioni |
| 1.5 | Etichette del minigrafico leggibili, non sovrapposte, non attraversate dalla linea, dentro il riquadro | `u1` | ✅ 10 px a schermo a tutte le larghezze, anche dopo ridimensionamento e rotazione (`u2`) |
| 1.6 | Blocchi del riquadro (titolo, «i», valore, data, grafico, dati, nota) senza sovrapposizioni; testo tagliato; scorrimento orizzontale | `u1` + immagini `shots/riquadro-*.png` guardate tutte | ✅. ⚠️ A 390 e 360 il «i» va a capo da solo sotto il titolo (M1) |
| 1.7 | Il riquadro dei valori non copre date ed etichette | `u1`: 21 posizioni (7 orizzontali × 3 verticali) per combinazione; `shots/tip-*.png` | ❌ **D1**: copre le date in basso (e a 768, 390 e 360 anche «19,65 $»), la nota sotto il grafico e, al telefono, la riga del percentile |
| 1.8 | Niente colori di allarme | immagini; CSS: linea `--ink-2`, cerchi `--ink` | ✅ (il bordo ambra del riquadro dei valori è quello di tutti i grafici) |
| 2.1 | Mouse e tocco a 0%, 1%, 25%, 50%, 75%, 99%, 100%: data e valore uguali al file | `u1` | ✅ 80 su 84. ❌ Il mouse a 1024 al 100% e il tocco a 768 allo 0% non danno nulla: **D3** |
| 2.2 | Bordi: ±4 px attorno al primo e all'ultimo punto | `u5-bordi.cjs` | ⚠️ **D3**: l'area sensibile finisce esattamente sul primo e sull'ultimo punto. Mezzo pallino dell'ultima seduta non risponde. Al telefono l'ultima seduta si prende solo in 1–1,5 px |
| 2.3 | Trascinamento del dito | `u7-trascina.cjs` (CDP, 390) | ❌ **D2**: il riquadro resta sulla data del primo tocco (10 mosse, 1 data). Nel grafico del dettaglio, nelle stesse condizioni, ne mostra 10 diverse |
| 2.4 | Uscita col mouse | `u1` | ✅ riquadro, linea verticale e punto nascosti |
| 2.5 | Tocco fuori dal grafico | `u1` | ✅ si chiude. ⚠️ Un tocco nella colonna delle etichette a destra (dentro l'svg, fuori dall'area sensibile) lascia aperto il riquadro precedente (M2) |
| 2.6 | Esc | `u8-esc.cjs` | ✅ come gli altri grafici: Esc non chiude il riquadro dei valori, né qui né nel grafico del dettaglio (1.14.0 e 1.13.1). Chiude il «i» e lo zoom |
| 2.7 | «i» col mouse (passaggio, uscita, clic) | `u1`, 1440, 1280, 1024 | ✅ |
| 2.8 | «i» al tocco | `u1`, 768, 390, 360 | ✅ dentro lo schermo (`shots/info-*.png`) |
| 2.9 | «i» con la tastiera: Tab dalla nota sopra (1 pressione), Invio, Tab fino a «Nella guida ↗», Esc con il focus che torna sul bottone, Spazio | `u1` | ✅ |
| 2.10 | Il link porta a un'ancora che esiste ed è visibile | `u1`: clic sul link in una scheda nuova, 1440 e 390 | ✅ `guida.html#credito-petrolio`, titolo a 12 px dall'alto. ⚠️ Il paragrafo del crack è a 504 px (computer) e a 1212 px (telefono, finestra di 844): M3 |
| 3.1 | Tabella e ordinamento per data uguali alla 1.13.1 | `u2-vista0.cjs`, 1440, 1024, 390 × 2 temi, stessi dati | ✅ |
| 3.2 | Clic o tocco su WTI e S&P 500: dettaglio, titolo, grafico (elementi per classe), legenda, riquadro dei valori | `u2` | ✅ identici |
| 3.3 | Profilo dei volumi | `u2` | ✅ 25 barre WTI (20 a 390), 10 S&P 500, come la 1.13.1 |
| 3.4 | Zoom trascinando ed Esc | `u2`, computer | ✅ identici |
| 3.5 | Linea del tempo dei massimi | `u2`: testo, elementi per classe, ordine tipico | ✅ identica |
| 3.6 | Riquadro del crack aperto e poi clic su una riga; cambio di vista e ritorno; ridimensionamento 1440→700→1440; rotazione 390→844 | `u2` | ✅ il minigrafico si ridisegna (viewBox 560→468→560; 314→307) |
| 3.7 | Console | tutti gli script | ✅ 0 errori e 0 avvisi |
| 4.1 | `data/ath.json` di main (senza `crack`) | `u3-mancanti.cjs`, 1440 e 390 × 2 temi | ✅ «—» e «Crack spread non disponibile (dato non presente in data/ath.json): tornerà dopo il prossimo aggiornamento.»; tabella con 9 righe |
| 4.2 | `crack` con tutti i campi null; con il motivo; `crack: null` | `u3` | ✅ «(dato incompleto)», «(HO=F fermo dal 25/11/2026)», «(dato non presente…)». Nessun numero, nessun grafico |
| 4.3 | Serie mancante; `chg3m` e `pct` mancanti | `u3` | ✅ «Minigrafico non disponibile: manca la serie dell'ultimo anno.» con i valori; «3 mesi: —» e niente riga del percentile |
| 4.4 | `data/ath.json` 404 e non JSON | `u3` | ✅ la vista dice «Dati della distanza dal massimo non disponibili (data/ath.json)…» come prima, e il crack dice «non disponibile». ⚠️ Due messaggi uno sotto l'altro (M4) |
| 5.1 | Il riquadro dice «future» e «solo riferimento» | `u4-testi.cjs` | ✅ titolo «Crack spread 3-2-1 (future) · solo riferimento», nota, riga «Fonti e note» con RB=F, HO=F e CL=F |
| 5.2 | Lo spot può differire | `u4` | ✅ nel «i», nella guida (#crack-spread) e nelle fonti (#fonti-ath). La nota sempre visibile dice «sui future di Yahoo» ma non nomina lo spot: va bene così, il titolo dice «(future)» |
| 5.3 | Nel backtest non ha anticipato petrolio né borsa | `u4` | ✅ nota, «i» e voce nella sezione dei Massimi della guida. Il paragrafo #crack-spread dice «non è un segnale» con i numeri |
| 5.4 | Niente parole da segnale | `u4`: allarme, attenzione, rischio, compra, vendi, pericolo, avviso, rialzista… | ✅ (l'unica occorrenza è «senza soglie né colori di allarme») |
| 5.5 | Guida: ancore #crack-spread, #credito-petrolio, #fonti-ath; link interni dei testi nuovi; niente scorrimento orizzontale | `u4`, 1440 e 390 × 2 temi | ✅ |

## Rilievi

### Bloccanti
Nessuno.

### Da correggere

**D1. Il riquadro dei valori del minigrafico copre le date, le etichette e il testo sotto.** `placeTip(…, 12)` lo mette 12 px sotto il puntatore. Il minigrafico è alto solo 84 px, quindi il riquadro (circa 50 px) finisce quasi sempre sulle date agli estremi e sulla nota. Al telefono, dove il grafico è a tutta larghezza, copre anche la prima riga dei dati.
- Passi: vista 0 → passare il mouse a metà del minigrafico (1440) o toccarlo (390).
- 1440: copre la nota e parte di «30/11/2026» (`shots/tip-1440-scuro.png`). 768: copre tutte e due le date (`shots/tip-768-scuro.png`). 390 e 360: copre «01/12/2025», «30/11/2026» e «93,8° percentile…» (`shots/tip-390-chiaro.png`); a un quarto del grafico anche «19,65 $».
- `u1`: in tutte le 12 combinazioni, tra 13 e 15 posizioni su 21 coprono qualcosa.
- Proposta: mettere il riquadro sopra il puntatore e dentro l'area del grafico, oppure fisso sopra il minigrafico. Un'altra via: mostrare data e valore della seduta indicata al posto di «36,80 $/barile, al 30/11/2026» finché il puntatore è sul grafico. Va scelta con l'utente.

**D2. Al telefono il riquadro non segue il dito.** `svg.crksp` non ha `touch-action: pan-y`, a differenza di tutti gli altri grafici (`svg.ts`, `svg.perf`, `svg.rrg`). Il browser prende il trascinamento e manda `pointercancel`, così per vedere un'altra seduta serve un altro tocco.
- Passi: 390, vista 0 → appoggiare il dito sul minigrafico e trascinarlo verso destra.
- `u7-output.txt`: minigrafico 1 data in 10 mosse, grafico del dettaglio 10 date.
- Proposta: aggiungere `touch-action: pan-y` a `.crksp`, come per gli altri grafici.

**D3. La prima e l'ultima seduta si prendono a fatica.** Il rettangolo sensibile va da `L` a `L + PW`, cioè finisce esattamente sul primo e sull'ultimo punto: metà del pallino dell'ultima seduta, e l'etichetta a destra, non rispondono.
- Al telefono l'ultima seduta (30/11) si prende solo in 1–1,5 px. A 768 il tocco esatto sul primo punto non dà nulla. A 1024 il mouse esattamente sull'ultimo punto non dà nulla (`u5-output.txt`).
- Proposta: allargare il rettangolo a tutto l'svg (`x: 0, width: W`). `show()` porta già il punto dentro `[L, L + PW]`, quindi fuori dai bordi mostrerebbe la prima o l'ultima seduta. Questo risolve anche M2.

### Minori

**M1. Al telefono il «i» del crack va a capo da solo sotto il titolo** (390 e 360, `shots/i-a-capo-390.png`, `u6-output.txt`). Il titolo occupa due righe e il «i» finisce su una terza. Il criterio usato nella QA della 1.13.0 (`pagina.cjs`) lo segnalerebbe. Il «i» di «Distanza dal massimo» fa lo stesso già nella 1.13.1, ma lì sta accanto ai bottoni d'ordine. Proposta: un titolo più corto al telefono, oppure il bottone dentro l'`h3`.

**M2. Un tocco sulla colonna delle etichette a destra lascia aperto il riquadro della seduta toccata prima.** Quel tocco è dentro l'svg ma fuori dall'area sensibile, e `hideOnTapOutside` chiude solo fuori dall'svg. Si risolve con D3.

**M3. Il link «Nella guida ↗» apre `#credito-petrolio`.** Al telefono il paragrafo del crack è un schermo e mezzo più in basso (1212 px con la finestra di 844; `shots/guida-390-scuro.png`). Esiste `#crack-spread`, che porta direttamente al paragrafo (`shots/guida-crack-390-*.png`). Proposta: `data-guide="crack-spread"`, se la scelta di `#credito-petrolio` non era voluta.

**M4. Con `data/ath.json` mancante (404) o non leggibile compaiono due messaggi**: quello della vista e «Crack spread non disponibile (dato non presente in data/ath.json)…». Il secondo, a file mancante, è un po' impreciso: non manca il dato, manca il file. Non è un errore: va bene anche così (`shots/mancante-404-390.png`).

### Osservazioni (nessuna azione richiesta)
- Oggi il percentile (93,8°) è sopra il 90° e il calo a 3 mesi (−49,9%) supera il 40%. Sono le due soglie del «crack estremo» descritto nella guida. La guida dice che quella regola non batte un giorno qualsiasi (54,5% contro 49,4%) e che i numeri dell'app non sono quelli dello spot del backtest, quindi i testi non lo presentano come un segnale. Chi legge però potrebbe fare il collegamento da solo.
- Le etichette 75,31 $ e 19,65 $ sono il massimo e il minimo dei 12 mesi. L'ultimo punto (36,80) sta vicino a «19,65 $», ma il valore grande a sinistra toglie ogni dubbio.
- Esc non chiude il riquadro dei valori, come negli altri grafici dell'app (`u8-output.txt`).

## File
- Script: `u1-riquadro.cjs` (punti 1 e 2), `u2-vista0.cjs` (punto 3), `u3-mancanti.cjs` (punto 4), `u4-testi.cjs` (punto 5), `u5-bordi.cjs`, `u6-i-a-capo.cjs`, `u7-trascina.cjs`, `u8-esc.cjs`.
- Esiti: `u1-output.txt` (455 ok, 16 non superati: D1 in 12 combinazioni, D3 in 4), `u2-output.txt` (85 su 85), `u3-output.txt` (108 su 108), `u4-output.txt` (24 ok; i 3 non superati sono falsi positivi o scelte accettabili, spiegati in 5.2–5.4), `u5`–`u8-output.txt`.
- Immagini: `shots/riquadro-*`, `shots/tip-*`, `shots/info-*`, `shots/guida-*`, `shots/mancante-*`, `shots/vista0-riga-*`, `shots/i-a-capo-390.png`, `shots/riquadro-844x390-chiaro.png`.
