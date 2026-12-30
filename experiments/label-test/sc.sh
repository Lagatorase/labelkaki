# corrected development scores: bash sc.sh tag tag
for t in "$@"; do node apply_correct.mjs dev $t; echo "$t raw $(.venv/Scripts/python score.py dev $t | grep ' clear' | awk '{printf "%s %s | ", $1, $8}') fixed $(.venv/Scripts/python score.py dev $t-fixed | grep ' clear' | awk '{printf "%s %s | ", $1, $8}')"; done
