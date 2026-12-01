#!/usr/bin/env bash
# Controllo QA 1.14.1: il test nuovo (test/members_stoxx.test.js) prende gli errori nella funzione?
# Copia scripts/, config/, js/, test/ e package.json del worktree in una cartella temporanea, introduce un errore alla
# volta in scripts/lib/members.js (copia) e lancia solo il test nuovo. Atteso: ogni mutazione fa fallire almeno un test.
# Uso: bash mutazioni.sh <worktree> <cartella temporanea>
set -u
WT=$1; TMP=$2
mut() { # nome, espressione perl
  rm -rf "$TMP"; mkdir -p "$TMP"
  cp -r "$WT/scripts" "$WT/config" "$WT/js" "$WT/test" "$WT/package.json" "$TMP/"
  perl -0pi -e "$2" "$TMP/scripts/lib/members.js"
  if cmp -s "$WT/scripts/lib/members.js" "$TMP/scripts/lib/members.js"; then echo "MUTAZIONE NON APPLICATA: $1"; return; fi
  out=$(cd "$TMP" && node --test test/members_stoxx.test.js 2>&1)
  fail=$(echo "$out" | grep -E '^# fail' | awk '{print $3}')
  echo "$1: test falliti $fail $( [ "${fail:-0}" -gt 0 ] && echo '→ preso' || echo '→ NON PRESO')"
}
mut "1. suffisso irlandese .I → .I (invece di .IR)" 's/I: \x27\.IR\x27/I: \x27.I\x27/'
mut "2. limite dei non convertiti: > diventa >=" 's/if \(bad\.length > SL_MAX_UNMAPPED\)/if (bad.length >= SL_MAX_UNMAPPED)/'
mut "3. membri: anche le righe senza Index Membership" 's/if \(c\[iMem\]\) members\.push/if (true) members.push/'
mut "4. simboli nuovi senza prezzi non controllati" 's/const ok = \[\];\n  for \(const s of fresh\) ok\.push\(await hasPrices\(s\)\);/const ok = fresh.map(() => true);/'
mut "5. candidati: weekend non saltati" 's/if \(dt\.getUTCDay\(\) === 0 \|\| dt\.getUTCDay\(\) === 6\) continue;//'
mut "6. classe: trattino tolto (SKFb.ST → SKFB.ST)" "s/\(r\[2\] \? '-' \+ r\[2\]\.toUpperCase\(\) : ''\)/(r[2] ? r[2].toUpperCase() : '')/"
mut "7. tabella dopo la regola (eccezioni ignorate se la regola dà un simbolo)" 's/if \(m\.ric && exc\[m\.ric\]\) return exc\[m\.ric\];//'
mut "8. meta non scritta in nextList" 's/  Object\.assign\(out, meta\);\n//'
rm -rf "$TMP"
