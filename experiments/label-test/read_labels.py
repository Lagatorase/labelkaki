"""Read label photos with the same small models the website would use."""
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np
from rapidocr import LangRec, ModelType, OCRVersion, RapidOCR

HERE = Path(__file__).parent


def engine(lang, size):
    # v6 small covers Japanese, Chinese and English, Korean has its own v5 model
    korean = lang == "ko"
    return RapidOCR(params={
        "Global.text_score": 0.3,
        "Global.max_side_len": size,
        "Det.ocr_version": OCRVersion.PPOCRV6, "Det.model_type": ModelType.SMALL,
        "Det.limit_side_len": size, "Det.limit_type": "max",
        "Rec.lang_type": LangRec.KOREAN if korean else {"ja": LangRec.JAPAN, "zh": LangRec.CH, "en": LangRec.EN}[lang],
        "Rec.ocr_version": OCRVersion.PPOCRV5 if korean else OCRVersion.PPOCRV6,
        "Rec.model_type": ModelType.MOBILE if korean else ModelType.SMALL,
    })


def main():
    lang, split, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
    ids = json.loads((HERE / "data" / "split.json").read_text(encoding="utf-8"))[split]
    ocr = engine(lang, size)
    out = {}
    for i in (x for x in ids if x.startswith(lang + "_")):
        img = cv2.imdecode(np.frombuffer((HERE / "data" / "photos" / f"{i}.jpg").read_bytes(), np.uint8), cv2.IMREAD_COLOR)
        t = time.time()
        r = ocr(img)
        out[i] = {"lines": list(r.txts or []), "seconds": round(time.time() - t, 2), "shape": img.shape[:2]}
    path = HERE / "out" / f"{split}_{lang}_{size}.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(lang, split, size, len(out), "photos, mean seconds", round(float(np.mean([o["seconds"] for o in out.values()])), 2))


main()
