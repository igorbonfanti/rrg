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
