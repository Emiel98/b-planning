#!/usr/bin/env bash
# Verwijdert uitsluitend branches uit een vastgelegde lijst (standaard de nieuwste
# docs/opschoning/branches-te-verwijderen-*.md), en alleen wanneer
# (1) de branchtip nog exact gelijk is aan de vastgelegde SHA en
# (2) die SHA nog steeds een voorouder is van origin/staging of origin/main.
# Anders wordt de branch overgeslagen. Beschermde namen worden altijd overgeslagen.
# Gebruik: bash scripts/opschoning/verwijder-geintegreerde-branches.sh [--uitvoeren] [lijst.md]
# Zonder --uitvoeren wordt alleen getoond wat er zou gebeuren (droogloop).
set -euo pipefail
DO=0; LIST=""
for a in "$@"; do case "$a" in --uitvoeren) DO=1;; *) LIST="$a";; esac; done
[ -z "$LIST" ] && LIST=$(ls docs/opschoning/branches-te-verwijderen-*.md 2>/dev/null | sort | tail -1)
[ -z "$LIST" ] && LIST="docs/opschoning/branches-verwijderd-2026-12-16.md"
echo "Lijst: $LIST"
git fetch -q origin staging main
[ "$(git rev-parse --is-shallow-repository)" = true ] && git fetch -q --unshallow origin
weg=0; al=0; over=0
while read -r b sha; do
  case "$b" in main|staging|development|release/*|backup/*|android*) echo "BESCHERMD   $b"; over=$((over+1)); continue;; esac
  cur=$(git ls-remote origin "refs/heads/$b" | cut -f1)
  if [ -z "$cur" ]; then echo "al weg      $b"; al=$((al+1)); continue; fi
  if [ "$cur" != "$sha" ]; then echo "OVERSLAAN   $b (tip gewijzigd)"; over=$((over+1)); continue; fi
  git cat-file -e "$sha^{commit}" 2>/dev/null || git fetch -q origin "$sha" 2>/dev/null || true
  if ! git merge-base --is-ancestor "$sha" origin/staging 2>/dev/null && ! git merge-base --is-ancestor "$sha" origin/main 2>/dev/null; then
    echo "OVERSLAAN   $b (niet in staging of main)"; over=$((over+1)); continue
  fi
  if [ $DO = 1 ]; then git push -q origin --delete "$b" && echo "verwijderd  $b"; else echo "zou weg     $b"; fi
  weg=$((weg+1))
done < <(grep -E '^\| `' "$LIST" | sed -E 's/^\| `([^`]+)` \| `([0-9a-f]+)` \|.*/\1 \2/')
echo "Samenvatting: $([ $DO = 1 ] && echo verwijderd || echo 'zou verwijderen') $weg, al weg $al, overgeslagen $over."
