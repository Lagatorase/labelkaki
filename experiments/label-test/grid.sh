# score several development settings: bash grid.sh f g
for t in "$@"; do node apply_correct.mjs dev $t; for x in $t $t-fixed; do echo "== $x"; .venv/Scripts/python score.py dev $x; done; done
