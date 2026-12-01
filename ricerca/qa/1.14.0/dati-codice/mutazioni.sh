#!/bin/bash
# QA 1.14.0: errori introdotti di proposito in una copia di scripts/lib/crack.js; per ognuno si lancia test/crack.test.js
# e test/pipeline.test.js e si guarda se falliscono. Uso: bash mutazioni.sh <radice del worktree>
cd "$1" || exit 2
F=scripts/lib/crack.js; cp $F /tmp/crack.orig.js
mut() { # nome, sed
  cp /tmp/crack.orig.js $F; sed -i "$2" $F
  if cmp -s $F /tmp/crack.orig.js; then echo "$1: MUTAZIONE NON APPLICATA"; return; fi
  out=$(node --test test/crack.test.js test/pipeline.test.js 2>&1); f=$(echo "$out" | grep -E '^# fail' | awk '{print $3}')
  echo "$1: test falliti = $f $( [ "$f" -gt 0 ] && echo PRESO || echo 'NON PRESO')"
}
mut 'M1 formula: 2×HO invece di 2×RB'            's/(2 \* rb + ho)/(rb + 2 * ho)/'
mut 'M2 percentile: uguali contati interi'         's/(below + eq \/ 2)/(below + eq)/'
mut 'M3 prezzo ≤ 0 non tolto (solo < 0)'          's/v\[k\] <= 0)) { out.nonPositive/v[k] < 0)) { out.nonPositive/'
mut 'M4 3 mesi: 61 giorni invece di 91'           's/days = 91, tol = 31/days = 61, tol = 31/'
mut 'M5 massimo 12 mesi su tutta la storia'        's/let i0 = n - 1; while (i0 > 0 \&\& c.dates\[i0 - 1\] > lo) i0--;/let i0 = 0;/'
mut 'M6 distanza invertita (max/last)'            's/r((last \/ mx - 1) \* 100, 1)/r((mx \/ last - 1) * 100, 1)/'
mut 'M7 maxAge ignorato'                          's/daysBetween(asOf, ref) > maxAge/daysBetween(asOf, ref) > maxAge + 100/'
mut 'M8 chiusura mancante riempita con 0 (ok sempre vero)' 's/const ok = (v) => v != null \&\& Number.isFinite(v);/const ok = (v) => true;/'
cp /tmp/crack.orig.js $F
cmp -s $F /tmp/crack.orig.js && echo "crack.js ripristinato"
