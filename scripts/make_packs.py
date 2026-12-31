"""Draws the four made-up snack packs and their small icons. Lettering becomes shapes, so visitors download no extra fonts.
Usage: python scripts/make_packs.py FONT_FOLDER  (a folder where the three @fontsource packages below are installed)"""
import sys
from pathlib import Path
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
FONTS = Path(sys.argv[1])
slices = {}

def glyph_font(family, char):
    # each font comes in many small files, so find the one that holds this character
    if family not in slices:
        slices[family] = [TTFont(f) for f in sorted((FONTS / "node_modules/@fontsource" / family / "files").glob("*-400-normal.woff2"))]
    return next(f for f in slices[family] if ord(char) in f.getBestCmap())

def words(text, family, width, top, tallest, fill):
    """One line of lettering, centred on the pack and as wide as allowed. Returns the shape and where it ends."""
    got = [(glyph_font(family, c), c) for c in text]
    wide = sum(f["hmtx"][f.getBestCmap()[ord(c)]][0] / f["head"].unitsPerEm for f, c in got)
    size = min(width / wide, tallest)
    x, base, pen = 200 - wide * size / 2, top + size * .86, SVGPathPen(None, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
    for f, c in got:
        name, k = f.getBestCmap()[ord(c)], size / f["head"].unitsPerEm
        f.getGlyphSet()[name].draw(TransformPen(pen, (k, 0, 0, -k, x, base)))
        x += f["hmtx"][name][0] * k
    return f'<path fill="{fill}" d="{pen.getCommands()}"/>', top + size

def dots(name, colour, size=9, r=2.9):
    return f'<pattern id="{name}" width="{size}" height="{size}" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><circle cx="{size/2}" cy="{size/2}" r="{r}" fill="{colour}"/></pattern>'

# every drawing sits in a 300 by 300 box
SODA = dots("d", "#1f9d63") + dots("e", "#e6c48d", 8, 2.4) + '''
<path d="M96 40 118 270" stroke="#fff" stroke-width="13"/><path d="M96 40 118 270" stroke="#d4213d" stroke-width="13" stroke-dasharray="13 13"/>
<path d="M78 112 102 278Q150 294 198 278L222 112Z" fill="#6fdc93"/><path d="M160 112 172 286Q188 283 198 278L222 112Z" fill="url(#d)"/>
<circle cx="150" cy="98" r="58" fill="#fff8e6"/><path d="M168 43A58 58 0 0 1 168 153Q196 100 168 43Z" fill="url(#e)"/>
<path d="M72 112Q92 98 108 114T146 114 186 114 228 110L224 130Q150 146 76 130Z" fill="#fff8e6"/>
<g fill="#d8ffe2"><circle cx="122" cy="176" r="8"/><circle cx="146" cy="214" r="6"/><circle cx="120" cy="238" r="9"/><circle cx="152" cy="162" r="5"/><circle cx="142" cy="256" r="5"/></g>
<path d="M170 34Q184 8 214 8" fill="none" stroke="#0b4531" stroke-width="6" stroke-linecap="round"/><circle cx="168" cy="50" r="24" fill="#d4213d"/><circle cx="160" cy="42" r="6" fill="#ff9aa6"/>'''

def disc(x, y):
    return f'<path d="M{x-72} {y}v24a72 26 0 0 0 144 0v-24Z" fill="#b02a45"/><path d="M{x+10} {y+26}v24a72 26 0 0 0 62-26v-24Z" fill="url(#d)"/><ellipse cx="{x}" cy="{y}" rx="72" ry="26" fill="#ef7487"/><ellipse cx="{x}" cy="{y}" rx="52" ry="16" fill="none" stroke="#f9a3ad" stroke-width="4"/>'
HAW = dots("d", "#6b1020", 8, 2.3) + dots("e", "#8a0f22") + "".join(disc(x, y) for x, y in [(122, 226), (130, 194), (116, 162), (126, 130), (120, 98), (132, 66)]) + '''
<path d="M226 160Q232 128 270 122 268 160 230 172Z" fill="#2f8a4c"/><path d="M226 166Q206 136 180 142 188 172 224 176Z" fill="#46a862"/>
<circle cx="222" cy="222" r="52" fill="#dd2338"/><path d="M240 173A52 52 0 0 1 240 271Q268 222 240 173Z" fill="url(#e)"/><circle cx="202" cy="202" r="9" fill="#ffb3b3"/><path d="M212 172l10 12 11-12" fill="none" stroke="#6b1020" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>'''

def crisp(x, y, turn, k):
    return f'<g transform="translate({x} {y}) rotate({turn}) scale({k})"><path d="M-82-8C-76-50-32-62 8-56S84-34 82 6 40 60-4 56-88 34-82-8Z" fill="#ffca45"/><path d="M22-55C62-48 84-30 82 6S40 60-4 56C40 40 56-4 22-55Z" fill="url(#d)"/><path d="M-60-14Q-20-40 24-30M-62 14Q-16-12 44-2M-40 36Q-6 18 36 26" fill="none" stroke="#e79a12" stroke-width="6" stroke-linecap="round"/></g>'
CRISPS = dots("d", "#e07f0c") + crisp(100, 210, -24, 1.02) + crisp(204, 176, 18, 1.04) + crisp(122, 92, 8, 1.08) + '''
<g fill="#fff" stroke="#12306b" stroke-width="3"><path d="m226 60 14-4 4 14-14 4zM250 92l10-2 2 10-10 2zM206 32l10-3 3 10-10 3zM40 146l11-3 3 11-11 3zM196 262l11-3 3 11-11 3z"/></g>'''

BANANA = dots("d", "#dc9a00") + dots("e", "#a86a00", 8, 2.3) + '''
<path d="M112 20h64v34h-64z" fill="#1c7a48"/><path d="M106 48h76v18h-76z" fill="#125c34"/>
<path d="M112 66h64c0 26 34 34 34 72v112q0 30-30 30h-72q-30 0-30-30V138c0-38 34-46 34-72Z" fill="#fff3b8"/><path d="M152 66h24c0 26 34 34 34 72v112q0 30-30 30h-34c30-40 34-150 6-214Z" fill="url(#d)" opacity=".75"/>
<path d="M58 176C96 226 168 236 238 158l18-34 14 6-6 40C236 262 118 296 52 216q-12-20 6-40Z" fill="#ffd02e"/><path d="M52 216C118 296 236 262 264 170c-60 66-150 82-206 26Z" fill="url(#e)"/><path d="m256 124 4-18 14 4-4 20zM58 176q-14 16-6 40l-10-8q-4-24 16-32Z" fill="#4a2b12"/>'''

PACKS = {
    "ja": dict(art=SODA, body="#0d6a46", side="#0b4531", ring="#c4ecb4", type="#fff8e6", lines=[("メロン", "dela-gothic-one"), ("ソーダ", "dela-gothic-one")], small="melon soda"),
    "zh": dict(art=HAW, body="#c2202f", side="#8a0f22", ring="#ffc3ae", type="#fff1e2", lines=[("山楂片", "zcool-qingke-huangyou")], small="haw flakes"),
    "en": dict(art=CRISPS, body="#1d4fbd", side="#12306b", ring="#b9defa", type="#ffffff", lines=[("Sea salt", "dela-gothic-one"), ("crisps", "dela-gothic-one")], small="crunchy cut"),
    "ko": dict(art=BANANA, body="#fffaf0", side="#e8c767", ring="#96d9b8", type="#4a2b12", lines=[("바나나", "black-han-sans"), ("우유맛", "black-han-sans")], small="banana milk"),
}

def zigzag(y, out):
    # the cut edge at the top and bottom of a crisp packet
    n, pts = 24, []
    for i in range(n + 1): pts.append(f"{20 + i * 360 / n:g} {y + (out if i % 2 else 0):g}")
    return pts

def pack(p):
    top, bottom = zigzag(10, -8), zigzag(550, 8)[::-1]
    shape = "M" + "L".join(top) + "L380 44Q396 280 380 516L" + "L".join(bottom) + "L20 516Q4 280 20 44Z"
    out, y = [], 62
    for text, family in p["lines"]:
        s, y = words(text, family, 292, y, 132 if len(p["lines"]) == 1 else 92, p["type"]); out.append(s); y += 2
    small, _ = words(p["small"], "dela-gothic-one", 300, 484, 22, p["type"])
    room = 466 - y; k = min(room, 290) / 290; cy = y + 8 + room / 2
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560"><defs>{dots("s", p["side"], 10, 3)}</defs>
<path d="{shape}" fill="{p["body"]}"/><path d="M348 44H380Q396 280 380 516H348Q372 280 348 44Z" fill="url(#s)"/><path d="M20 44H380M20 516H380" stroke="{p["side"]}" stroke-width="3" stroke-dasharray="3 7"/>
<circle cx="200" cy="{cy:.0f}" r="{room / 2 + 6:.0f}" fill="{p["ring"]}"/>{"".join(out)}<g transform="translate({200 - 150 * k:.1f} {cy - 150 * k:.1f}) scale({k:.3f})">{p["art"]}</g>{small}</svg>'''

out = ROOT / "public/packs"; out.mkdir(exist_ok=True)
for lang, p in PACKS.items():
    (out / f"{lang}.svg").write_text(pack(p), encoding="utf-8", newline="\n")
    (out / f"{lang}-icon.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">{p["art"]}</svg>', encoding="utf-8", newline="\n")
    print(lang, (out / f"{lang}.svg").stat().st_size)
