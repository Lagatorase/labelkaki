"""First 5 photos per language are for choosing settings, the rest are the test set."""
import json
import random
from pathlib import Path

DATA = Path(__file__).parent / "data"
pool = [json.loads(x) for x in open(DATA / "pool.jsonl", encoding="utf-8")]
split = {"dev": [], "test": []}
for lang in ("ja", "ko", "zh", "en"):
    items = sorted((p for p in pool if p["lang"] == lang), key=lambda p: p["id"])
    random.Random(f"20261231-{lang}").shuffle(items)  # same order as the download script
    ids = [p["id"] for p in items[:45] if (DATA / "photos" / f"{p['id']}.jpg").exists()]
    split["dev"] += ids[:5]
    split["test"] += ids[5:]
(DATA / "split.json").write_text(json.dumps(split))
print({k: len(v) for k, v in split.items()})
