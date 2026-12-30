"""Characters that appear on labels in each language, from products that are not in the test."""
import json
import unicodedata
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
photos = {p.stem for p in (HERE / "data" / "photos").glob("*.jpg")}
pool = [json.loads(x) for x in open(HERE / "data" / "pool.jsonl", encoding="utf-8")]
words = json.loads((HERE / "browser" / "words.json").read_text(encoding="utf-8"))
basic = [chr(c) for c in range(33, 127)] + list("、。，．：；（）［］【】「」『』〔〕・·•／％～〜ー－−–—＋×°℃℉μµ①②③④⑤⑥⑦⑧⑨⑩ⅠⅡⅢⅣ※＊●■◆▲△○◎★αβγδεé’‘“”®™©+*½¼")
out = {}
for lang in ("ja", "ko", "zh", "en"):
    count = Counter()
    for p in pool:
        if p["lang"] == lang and p["id"] not in photos:
            count.update(set(p["typed"]))
    keep = {c for c, n in count.items() if n >= 2 and unicodedata.category(c)[0] in "LN"}
    keep |= set("".join(words[lang])) | set(basic)
    if lang == "ja":
        keep |= {chr(c) for c in range(0x3041, 0x30FF)}
        # volunteers sometimes type Chinese forms that are never printed on Japanese labels
        def printed_in_japan(c):
            try:
                c.encode("cp932")
                return True
            except UnicodeEncodeError:
                return False
        keep = {c for c in keep if printed_in_japan(c)}
    if lang == "ko":
        keep |= {bytes([a, b]).decode("euc_kr") for a in range(0xB0, 0xC9) for b in range(0xA1, 0xFF)}
        keep = {c for c in keep if not ("\u3040" <= c <= "\u30ff" or "\u4e00" <= c <= "\u9fff")}
    if lang == "en":
        keep = {c for c in keep if ord(c) < 0x250 or c in basic}
    if lang == "zh":
        keep = {c for c in keep if not "\u3040" <= c <= "\u30ff" and not "\uac00" <= c <= "\ud7af"}
    out[lang] = "".join(sorted(keep))
    print(lang, len(keep))
(HERE / "browser" / "public" / "charsets.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
