"""Draws the made-up sample label and the picture shown when the site is shared."""
import io, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
JP = "C:/Windows/Fonts/YuGothM.ttc"
JPB = "C:/Windows/Fonts/YuGothB.ttc"

def rounded(weight, size):
    # the site's font is stored compressed, so unpack it in memory first
    f = TTFont(ROOT / f"node_modules/@fontsource/m-plus-rounded-1c/files/m-plus-rounded-1c-latin-{weight}-normal.woff2")
    f.flavor = None
    b = io.BytesIO(); f.save(b); b.seek(0)
    return ImageFont.truetype(b, size)

def sample():
    rows = [("名　　称", ["紅茶飲料"]),
            ("原材料名", ["牛乳（国内製造）、砂糖、紅茶、全粉乳、", "デキストリン、食塩／香料、乳化剤、", "ビタミンC、カゼインNa、", "甘味料（アセスルファムK、スクラロース）、", "増粘剤（カラギナン）"]),
            ("内 容 量", ["500ml"]), ("賞味期限", ["容器上部に記載"]),
            ("保存方法", ["高温・直射日光をさけて保存してください。"])]
    im = Image.new("RGB", (1500, 1290), "#fbfaf6"); d = ImageDraw.Draw(im)
    f, b = ImageFont.truetype(JP, 46), ImageFont.truetype(JPB, 46)
    y = 60
    d.text((70, y), "ミルクティー（見本）", font=ImageFont.truetype(JPB, 60), fill="#20242c"); y += 120
    top = y
    for name, lines in rows:
        h = 34 + 66 * len(lines)
        d.rectangle((70, y, 1430, y + h), outline="#20242c", width=3); d.line((330, y, 330, y + h), fill="#20242c", width=3)
        d.text((96, y + 14), name, font=b, fill="#20242c")
        for i, t in enumerate(lines): d.text((356, y + 14 + 66 * i), t, font=f, fill="#20242c")
        y += h
    y += 34
    d.text((70, y), "栄養成分表示 100ml当たり", font=b, fill="#20242c")
    d.text((70, y + 72), "エネルギー 38kcal　たんぱく質 0.8g　脂質 0.9g", font=f, fill="#20242c")
    d.text((70, y + 140), "飽和脂肪酸 0.6g　炭水化物 6.6g　糖類 6.2g　食塩相当量 0.09g", font=ImageFont.truetype(JP, 42), fill="#20242c")
    # a slight tilt and softness, like a real photo
    im = im.rotate(-1.2, expand=True, fillcolor="#8fb3c4", resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(0.6))
    im.quantize(64).save(ROOT / "public/sample.png", optimize=True)

def share():
    im = Image.new("RGB", (1200, 630), "#cfe6f1"); d = ImageDraw.Draw(im); ink = "#14305c"
    d.text((70, 60), "Labelkaki", font=rounded(800, 40), fill=ink)
    d.multiline_text((70, 150), "Find out what's\nin the snack you\ncan't read", font=rounded(800, 72), fill=ink, spacing=14)
    d.text((70, 510), "Free, no account. Photos stay on your device.", font=rounded(400, 28), fill=ink)
    card = Image.new("RGB", (400, 450), "white"); c = ImageDraw.Draw(card)
    for i, (jp, en) in enumerate([("砂糖", "Sugar"), ("全粉乳", "Whole milk powder"), ("乳化剤", "Emulsifier"), ("香料", "Flavouring")]):
        c.text((30, 24 + i * 106), jp, font=ImageFont.truetype(JP, 38), fill=ink); c.text((30, 72 + i * 106), en, font=rounded(800, 26), fill=ink)
        if i: c.line((30, 12 + i * 106, 370, 12 + i * 106), fill="#a9cbdc", width=2)
    card = card.convert("RGBA").rotate(-3, expand=True, resample=Image.BICUBIC)
    im.paste(card, (735, 80), card); im.save(ROOT / "public/share.png", optimize=True)

sample(); share()
