"""Pick random ingredient label photos from the Open Food Facts bulk export and download them.

Step 1 reads export rows from stdin and keeps the ones I can use:
  curl -sL https://static.openfoodfacts.org/data/en.openfoodfacts.org.products.csv.gz | gzip -dc \\
    | grep -E 'ingredients_(ja|ko|zh|en)\\.' | python fetch_labels.py filter
Step 2 draws the sample and downloads the photos:
  python fetch_labels.py photos
"""
import io
import json
import random
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
from PIL import Image, ImageOps

DATA = Path(__file__).parent / "data"
SEED = 20261231
PER_LANG = {"ja": 45, "ko": 71, "zh": 100, "en": 90}  # more than I need, because some photos are missing or not clear

# column positions in the export, checked against its header on 31 Dec 2026
CODE, NAME, COUNTRIES, TEXT, PHOTO = 0, 10, 40, 42, 84


def filter_rows():
    DATA.mkdir(exist_ok=True)
    counts = {}
    with open(DATA / "pool.jsonl", "w", encoding="utf-8") as out:
        for raw in sys.stdin.buffer:
            row = raw.decode("utf-8", "replace").rstrip("\n").split("\t")
            if len(row) <= PHOTO:
                continue
            m = re.search(r"ingredients_(ja|ko|zh|en)\.\d+", row[PHOTO])
            text = row[TEXT].strip()
            if not m or len(text) < 10:
                continue
            lang = m.group(1)
            if lang == "en" and "en:singapore" not in row[COUNTRIES]:
                continue  # English labels only count when the product is sold in Singapore
            url = re.sub(r"\.\d+\.jpg$", ".full.jpg", row[PHOTO])  # full size, not the preview
            out.write(json.dumps({"id": f"{lang}_{row[CODE]}", "lang": lang, "name": row[NAME],
                                  "typed": text, "url": url}, ensure_ascii=False) + "\n")
            counts[lang] = counts.get(lang, 0) + 1
    print("usable products", counts)


def get(url):
    for wait in (0, 3, 8):
        time.sleep(wait)
        try:
            r = requests.get(url, headers={"User-Agent": "LabelReaderTest/0.1"}, timeout=40)
            if r.ok:
                return r
        except requests.RequestException:
            pass
    return None


def download(item):
    """Rebuild the ingredients photo from the original in the project's public bulk store."""
    path = DATA / "photos" / f"{item['id']}.jpg"
    if path.exists():
        return True
    started = time.time()
    code = item["id"][3:]
    info = get(f"https://world.openfoodfacts.org/api/v2/product/{code}?fields=code,images")
    crop = info and info.json().get("product", {}).get("images", {}).get(f"ingredients_{item['lang']}")
    if not crop:
        time.sleep(max(0, 3 - (time.time() - started)))
        return False
    c = code.zfill(13)
    raw = get(f"https://openfoodfacts-images.s3.eu-west-3.amazonaws.com/data/{c[:3]}/{c[3:6]}/{c[6:9]}/{c[9:]}/{crop['imgid']}.jpg")
    if raw is None:
        return False
    im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw.content))).convert("RGB")
    angle = float(crop.get("angle") or 0)
    if angle:
        im = im.rotate(-angle, expand=True)
    x1, y1, x2, y2 = (float(crop.get(k) or 0) for k in ("x1", "y1", "x2", "y2"))
    if x2 > x1 >= 0 and y2 > y1 >= 0:
        # crop corners are given for a 400 px preview, or for the full photo
        k = max(im.size) / 400 if str(crop.get("coordinates_image_size", "400")) == "400" else 1
        im = im.crop((round(x1 * k), round(y1 * k), round(x2 * k), round(y2 * k)))
    want = crop["sizes"]["full"]
    if abs(im.width / im.height - want["w"] / want["h"]) > 0.05 * want["w"] / want["h"]:
        print("shape differs, skipped", item["id"], im.size, want)
        return False
    im.save(path, quality=95)
    time.sleep(max(0, 3 - (time.time() - started)))  # stays under 100 product lookups a minute
    return True


def photos():
    (DATA / "photos").mkdir(parents=True, exist_ok=True)
    pool = [json.loads(x) for x in open(DATA / "pool.jsonl", encoding="utf-8")]
    sample = []
    for lang in ("ja", "ko", "zh", "en"):
        items = sorted((p for p in pool if p["lang"] == lang), key=lambda p: p["id"])
        random.Random(f"{SEED}-{lang}").shuffle(items)
        items = items[:PER_LANG[lang]]
        with ThreadPoolExecutor(4) as ex:
            ok = list(ex.map(download, items))
        got = [i for i, good in zip(items, ok) if good]
        print(lang, "picked", len(items), "downloaded", len(got), flush=True)
        sample += got
    (DATA / "sample.json").write_text(json.dumps(sample, ensure_ascii=False, indent=1), encoding="utf-8")


{"filter": filter_rows, "photos": photos}[sys.argv[1]]()
