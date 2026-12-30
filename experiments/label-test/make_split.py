"""The first 5 photos per language I downloaded are for choosing settings, the rest are the test set."""
import json
import random
from pathlib import Path

DATA = Path(__file__).parent / "data"
pool = [json.loads(x) for x in open(DATA / "pool.jsonl", encoding="utf-8")]
# fixed list, so photos that arrive later can never move a tuning photo into the test
DEV = """ja_4903308030358 ja_0245069705903 ja_4901408502034 ja_4589795680674 ja_4901385083625 ko_8809069960483 ko_8801085883395 ko_8801906162241 ko_8809962582065 ko_8801382148524
zh_0078895939576 zh_6911988014924 zh_6971095495634 zh_6924743919211 zh_4891028725084 en_4806536670030 en_9310082127894 en_9555243803075 en_8888440008174 en_8886467100086""".split()
split = {"dev": DEV, "test": []}
for lang in ("ja", "ko", "zh", "en"):
    items = sorted((p for p in pool if p["lang"] == lang), key=lambda p: p["id"])
    random.Random(f"20261231-{lang}").shuffle(items)  # same order as the download script
    ids = [p["id"] for p in items if (DATA / "photos" / f"{p['id']}.jpg").exists()]
    split["test"] += [i for i in ids if i not in DEV]
(DATA / "split.json").write_text(json.dumps(split))
print({k: len(v) for k, v in split.items()})
