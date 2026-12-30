"""Print what was read for some settings: python show.py ja d e f"""
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
lang, *tags = sys.argv[1:]
for t in tags:
    print("==", t)
    for k, v in json.loads((Path(__file__).parent / "out" / f"dev_{lang}_{t}.json").read_text(encoding="utf-8")).items():
        print(k, v["seconds"], " | ".join(v["lines"])[:600])
