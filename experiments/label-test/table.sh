for t in "$@"; do node apply_correct.mjs dev $t; (echo -n "$t "; .venv/Scripts/python score.py dev $t-fixed | grep " clear" | awk '{printf "%s %s | ", $1, $8}'; echo) & done; wait
