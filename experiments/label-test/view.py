"""Make a zoomed view of a label photo: python view.py <id> <out.jpg> [left top right bottom as 0-1] [rotate degrees]"""
import sys
from pathlib import Path

from PIL import Image, ImageOps

pid, out, *rest = sys.argv[1:]
im = ImageOps.exif_transpose(Image.open(Path(__file__).parent / "data" / "photos" / f"{pid}.jpg")).convert("RGB")
if len(rest) in (1, 5):
    im = im.rotate(-float(rest.pop()), expand=True)
if len(rest) == 4:
    l, t, r, b = map(float, rest)
    im = im.crop((int(l * im.width), int(t * im.height), int(r * im.width), int(b * im.height)))
im.thumbnail((1500, 1500))
if max(im.size) < 1100:
    k = 1100 / max(im.size)
    im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
im.save(out, quality=92)
print(im.size)
