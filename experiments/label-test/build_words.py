"""Make a list of common ingredient names from products that are not in the test."""
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).parent
pool = [json.loads(x) for x in open(HERE / "data" / "pool.jsonl", encoding="utf-8")]
photos = {p.stem for p in (HERE / "data" / "photos").glob("*.jpg")}

words = {}
for lang in ("ja", "ko", "zh", "en"):
    count = Counter()
    for p in pool:
        if p["lang"] != lang or p["id"] in photos:
            continue
        text = unicodedata.normalize("NFKC", p["typed"]).lower() if lang == "en" else unicodedata.normalize("NFKC", p["typed"])
        seen = set()
        for w in re.split(r"[、,，;；:：/／()（）\[\]【】〔〕{}<>《》。.\n*•・·]+", text):
            w = re.sub(r"\d+(\.\d+)?\s*%", "", w).strip(" -_\"'")
            if 2 <= len(w) <= 40 and not re.search(r"\d{2,}", w):
                seen.add(w)
        count.update(seen)  # once per product
    words[lang] = [w for w, n in count.most_common() if n >= (2 if lang == "ko" else 3)]
    if lang == "ko":
        # few Korean products in the export, so I added standard names used on Korean labels
        words[lang] += [w for w in (HERE / "ko_common.txt").read_text(encoding="utf-8").split() if w not in words[lang]]
    print(lang, len(words[lang]), words[lang][:25])
(HERE / "browser" / "words.json").write_text(json.dumps(words, ensure_ascii=False), encoding="utf-8")
