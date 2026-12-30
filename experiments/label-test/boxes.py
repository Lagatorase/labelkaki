"""Draw what the detector marked: python boxes.py <id> <size> <thresh> <out.jpg>"""
import json, sys, math
from pathlib import Path
from PIL import Image, ImageDraw
pid, size, th, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
d = json.loads(Path(f"out/dev_{pid[:2]}_scales.json").read_text(encoding="utf-8"))[pid]
p = next(x for x in d["passes"] if x["size"] == size and x["thresh"] == th)
im = Image.open(f"data/photos/{pid}.jpg").convert("RGB")
a = d["angle"] if abs(d["angle"]) > 0.015 else 0
W = 1400
k = W / max(im.size)
im = im.resize((round(im.width * k), round(im.height * k))).rotate(math.degrees(a), expand=True, fillcolor="white")
g = ImageDraw.Draw(im)
for i in p["items"]:
    g.polygon([(x * W, y * W) for x, y in i["poly"]], outline=(255, 0, 0) if i["score"] > .8 else (0, 0, 255), width=3)
im.save(out)
