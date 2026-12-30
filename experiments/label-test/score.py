"""Score what the models read against the checked ingredient lists."""
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

import numpy as np

HERE = Path(__file__).parent


def clean(s):
    # same form for full-width and half-width, no case, spaces, punctuation or percentages
    s = unicodedata.normalize("NFKC", s).lower()
    s = re.sub(r"\d+(\.\d+)?\s*%", "", s).replace("麴", "麹")
    return "".join(c for c in s if unicodedata.category(c)[0] in "LN")


def best_distance(name, text):
    """Fewest edits needed to find name anywhere inside text."""
    prev = [0] * (len(text) + 1)
    for i, a in enumerate(name, 1):
        cur = [i]
        for j, b in enumerate(text, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a != b)))
        prev = cur
    return min(prev)


def is_read(name, text):
    if name in text:
        return True
    allowed = len(name) // 10  # 1 wrong character per 10
    return allowed > 0 and best_distance(name, text) <= allowed


NOT_INGREDIENTS = {"その他", "其他", "기타", "other", "others"}


def score(truth, read):
    rows = []
    for pid, t in truth.items():
        text = clean("".join(read[pid]["lines"]))
        names = [n for n in (clean(x) for x in t["ingredients"]) if n and n not in NOT_INGREDIENTS and not (len(n) == 1 and n.isascii())]  # a lone letter would match anything
        hits = [is_read(n, text) for n in names]
        rows.append({"id": pid, "lang": pid[:2], "clear": t["clear"], "n": len(names), "ok": sum(hits),
                     "missed": [n for n, h in zip(names, hits) if not h]})
    return rows


def interval(rows, n=2000):
    # resample whole photos, because ingredients on one photo are not independent
    rng = np.random.default_rng(0)
    ok, tot = np.array([r["ok"] for r in rows]), np.array([r["n"] for r in rows])
    pick = rng.integers(0, len(rows), (n, len(rows)))
    return np.percentile(ok[pick].sum(1) / tot[pick].sum(1), [2.5, 97.5])


def main():
    split, size = sys.argv[1], sys.argv[2]
    truth = {}
    for f in sorted((HERE / "data").glob("truth_*.json")):
        truth.update(json.loads(f.read_text(encoding="utf-8")))
    ids = json.loads((HERE / "data" / "split.json").read_text(encoding="utf-8"))[split]
    read = {}
    for f in (HERE / "out").glob(f"{split}_*_{size}.json"):
        read.update(json.loads(f.read_text(encoding="utf-8")))
    rows = score({i: truth[i] for i in ids if i in read and truth.get(i, {}).get("ingredients")}, read)
    groups = defaultdict(list)
    for r in rows:
        kind = "clear" if r["clear"] else "not clear"
        groups[("all", kind)].append(r)
        groups[(r["lang"], kind)].append(r)
    for key, g in sorted(groups.items()):
        lo, hi = interval(g)
        print(f"{key[0]:4}{key[1]:10} photos {len(g):3}  ingredients {sum(r['n'] for r in g):4}  "
              f"correct {sum(r['ok'] for r in g) / sum(r['n'] for r in g):.1%}  (95% range {lo:.1%} to {hi:.1%})")
    (HERE / "out" / f"score_{split}_{size}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
