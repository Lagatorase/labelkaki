"""Download a random sample of ingredient label photos from Open Food Facts."""
import json
import random
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

HERE = Path(__file__).parent
DATA = HERE / "data"
SEARCH = "https://world.openfoodfacts.org/api/v2/search"
HEADERS = {"User-Agent": "LabelReaderTest/0.1"}
SEED = 20261231
PER_LANG = 45  # more than I need, because some photos will not be clear
PAGES = 3

# which countries to search for each language
SOURCES = {
    "ja": ["japan"],
    "ko": ["south-korea"],
    "zh": ["china", "taiwan", "hong-kong"],
    "en": ["singapore"],
}


def search(lang, country, page):
    params = {
        "countries_tags_en": country,
        "states_tags": "en:ingredients-photo-selected",
        "fields": f"code,product_name,ingredients_text_{lang},selected_images",
        "page_size": 100,
        "page": page,
    }
    for attempt in range(4):
        try:
            r = requests.get(SEARCH, params=params, headers=HEADERS, timeout=60)
            if r.ok and "json" in r.headers.get("content-type", ""):
                return r.json().get("products", [])
            print(f"  {country} page {page}: http {r.status_code}, waiting", flush=True)
        except requests.RequestException as e:
            print(f"  {country} page {page}: {type(e).__name__}, waiting", flush=True)
        time.sleep(15 * (attempt + 1))
    return []


def photo_url(product, lang):
    shown = product.get("selected_images", {}).get("ingredients", {}).get("display", {})
    url = shown.get(lang)
    # the display size is 400 px, I want the full photo
    return url.replace(".400.jpg", ".full.jpg") if url else None


def download(item):
    path = DATA / "photos" / f"{item['id']}.jpg"
    if path.exists():
        return True
    try:
        r = requests.get(item["url"], headers=HEADERS, timeout=60)
        if r.ok and r.content[:2] == b"\xff\xd8":
            path.write_bytes(r.content)
            return True
    except requests.RequestException:
        pass
    return False


def main():
    (DATA / "photos").mkdir(parents=True, exist_ok=True)
    rng = random.Random(SEED)
    chosen = []
    for lang in sys.argv[1:] or SOURCES:
        pool = {}
        for country in SOURCES[lang]:
            for page in range(1, PAGES + 1):
                for p in search(lang, country, page):
                    text = (p.get(f"ingredients_text_{lang}") or "").strip()
                    url = photo_url(p, lang)
                    if url and len(text) >= 15:
                        pool[p["code"]] = {
                            "id": f"{lang}_{p['code']}", "lang": lang, "url": url,
                            "name": p.get("product_name", ""), "typed": text,
                        }
                time.sleep(7)  # stay under their search limit
        items = sorted(pool.values(), key=lambda x: x["id"])
        rng.shuffle(items)
        with ThreadPoolExecutor(4) as ex:
            ok = list(ex.map(download, items[:PER_LANG]))
        got = [i for i, good in zip(items, ok) if good]
        print(f"{lang}: {len(items)} usable, {len(got)} downloaded", flush=True)
        chosen += got
    (DATA / "sample.json").write_text(json.dumps(chosen, ensure_ascii=False, indent=1), encoding="utf-8")
    print("total", len(chosen))


main()
