#!/usr/bin/env bash
# Verwijdert uitsluitend de branches uit docs/opschoning/branches-verwijderd-2026-12-16.md,
# en alleen wanneer (1) de branchtip nog exact gelijk is aan de vastgelegde SHA en
# (2) die SHA nog steeds een voorouder van origin/staging is. Anders wordt de branch overgeslagen.
# Gebruik: bash scripts/opschoning/verwijder-geintegreerde-branches.sh [--uitvoeren]
# Zonder --uitvoeren wordt alleen getoond wat er zou gebeuren (droogloop).
set -euo pipefail
LIST="docs/opschoning/branches-verwijderd-2026-12-16.md"
DO=0; [ "${1:-}" = "--uitvoeren" ] && DO=1
git fetch -q origin staging
[ "$(git rev-parse --is-shallow-repository)" = true ] && git fetch -q --unshallow origin
grep -E '^\| `' "$LIST" | sed -E 's/^\| `([^`]+)` \| `([0-9a-f]+)` \|.*/\1 \2/' | while read -r b sha; do
  cur=$(git ls-remote origin "refs/heads/$b" | cut -f1)
  if [ -z "$cur" ]; then echo "al weg      $b"; continue; fi
  if [ "$cur" != "$sha" ]; then echo "OVERSLAAN   $b (tip gewijzigd)"; continue; fi
  if ! git merge-base --is-ancestor "$sha" origin/staging 2>/dev/null; then
    git fetch -q origin "$sha" 2>/dev/null || true
    git merge-base --is-ancestor "$sha" origin/staging || { echo "OVERSLAAN   $b (niet in staging)"; continue; }
  fi
  if [ $DO = 1 ]; then git push -q origin --delete "$b" && echo "verwijderd  $b"; else echo "zou weg     $b"; fi
done
