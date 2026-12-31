"""Draws the made-up sample label. The share picture comes from share.html, see the note inside it."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
JP = "C:/Windows/Fonts/YuGothM.ttc"
JPB = "C:/Windows/Fonts/YuGothB.ttc"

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

sample()
