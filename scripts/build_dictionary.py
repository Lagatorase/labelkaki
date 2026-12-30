"""Builds src/data from the checked tables in data/terms and data/additives.json."""
import json, re, sys
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
TERMS, OUT = ROOT / "data" / "terms", ROOT / "src" / "data"

# fixes I made after reading through the tables
SKIP = {("en", "air"), ("en", "lactis"), ("zh", "鸡全蛋粉0")}
EXTRA = {
    "en": [("maltitol", "Maltitol", "E965", "sweetener"), ("sorbitol", "Sorbitol", "E420", "sweetener"), ("water", "Water", "", "food"), ("Permitted flavouring", "Flavouring", "G-FLAVOUR", "additive")],
    "ja": [("水", "Water", "", "food"), ("酢", "Vinegar", "", "food"), ("塩", "Salt", "", "food"), ("油", "Oil", "", "food"), ("米", "Rice", "", "food"), ("卵", "Egg", "", "food"), ("V.C", "Vitamin C", "E300", "additive"), ("食品添加物", "Food additives", "", "note")],
    "ko": [("물", "Water", "", "food"), ("쌀", "Rice", "", "food"), ("밀", "Wheat", "", "food"), ("콩", "Soya bean", "", "food"), ("식품첨가물", "Food additives", "", "note")],
    "zh": [("水", "Water", "", "food"), ("盐", "Salt", "", "food"), ("鹽", "Salt", "", "food"), ("糖", "Sugar", "", "food"), ("醋", "Vinegar", "", "food"), ("米", "Rice", "", "food"), ("茶", "Tea", "", "food"), ("单双甘油脂肪酸酯", "Mono- and diglycerides of fatty acids", "E471", "additive"), ("單雙甘油脂肪酸酯", "Mono- and diglycerides of fatty acids", "E471", "additive"), ("食品添加剂", "Food additives", "", "note"), ("食品添加物", "Food additives", "", "note"), ("单,双甘油脂肪酸酯", "Mono- and diglycerides of fatty acids", "E471", "additive"), ("單,雙甘油脂肪酸酯", "Mono- and diglycerides of fatty acids", "E471", "additive")]
    + [("南瓜", "Pumpkin", "", "food"), ("胡萝卜", "Carrot", "", "food"), ("白菜", "Cabbage", "", "food"), ("大白菜", "Napa cabbage", "", "food"), ("白蘿蔔", "White radish", "", "food"), ("白萝卜", "White radish", "", "food"), ("菠菜", "Spinach", "", "food"), ("高麗菜", "Cabbage", "", "food"), ("玉米", "Corn", "", "food"), ("紫薯", "Purple sweet potato", "", "food"), ("紅薯", "Sweet potato", "", "food"), ("红薯", "Sweet potato", "", "food"), ("地瓜", "Sweet potato", "", "food"), ("山药", "Chinese yam", "", "food"), ("香蕉", "Banana", "", "food"), ("苹果", "Apple", "", "food"), ("蘋果", "Apple", "", "food"), ("芒果", "Mango", "", "food"), ("葡萄", "Grape", "", "food"), ("桃", "Peach", "", "food"), ("梨", "Pear", "", "food"), ("菠萝", "Pineapple", "", "food"), ("鳳梨", "Pineapple", "", "food"), ("橙", "Orange", "", "food"), ("蓝莓", "Blueberry", "", "food"), ("藍莓", "Blueberry", "", "food"), ("虾", "Prawn", "", "food"), ("蝦", "Prawn", "", "food"), ("鱼", "Fish", "", "food"), ("魚", "Fish", "", "food"), ("牛肉", "Beef", "", "food"), ("鸡肉", "Chicken", "", "food"), ("雞肉", "Chicken", "", "food"), ("猪肉", "Pork", "", "food"), ("豬肉", "Pork", "", "food"), ("羅勒", "Basil", "", "food"), ("罗勒", "Basil", "", "food"), ("綠花椰菜", "Broccoli", "", "food"), ("西兰花", "Broccoli", "", "food"), ("番茄", "Tomato", "", "food"), ("海苔", "Seaweed", "", "food"), ("洋葱", "Onion", "", "food"), ("洋蔥", "Onion", "", "food"), ("抹茶", "Matcha", "", "food"), ("绿茶", "Green tea", "", "food"), ("綠茶", "Green tea", "", "food"), ("红茶", "Black tea", "", "food"), ("紅茶", "Black tea", "", "food"), ("乌龙茶", "Oolong tea", "", "food"), ("烏龍茶", "Oolong tea", "", "food")],
}
# additives without one single number get a group of their own
GROUPS = [
    ("G-STARCH", r"modified (tapioca |potato |corn )?starch$"), ("G-CAFFEINE", r"^caffeine"), ("G-CASEINATE", r"caseinate"),
    ("G-SULPHITES", r"^sulphites"), ("G-PHOSPHATES", r"^phosphates"), ("G-HUMECTANT", r"humectant"), ("G-ANTIFOAM", r"^anti-foaming"),
    ("G-FLOURTREAT", r"flour treatment|dough condition|bread improver"), ("G-COLOURFIX", r"colour (fixative|retention)|curing agent"),
    ("G-SUGARALCOHOLSYRUP", r"starch syrup \(sugar alcohol"), ("G-ALLULOSE", r"^allulose"), ("G-TREHALOSE", r"^trehalose"),
    ("G-VANILLIN", r"vanillin"), ("G-MONASCUS", r"red yeast rice colour|monascus"), ("G-SAFFLOWER", r"safflower"), ("G-LAC", r"^lac colour"),
    ("G-GARDENIARED", r"gardenia red"), ("G-POLYLYSINE", r"polylysine"), ("G-CYCLODEXTRIN", r"^cyclodextrin"), ("G-MONKFRUIT", r"monk fruit (sweet|extract)"),
    ("G-GUMBASE", r"gum base"), ("G-SPICEEXTRACT", r"spice extract"), ("G-BITTER", r"bittering"), ("G-MOULDFRUIT", r"imazalil|fludioxonil|azoxystrobin|pyrimethanil"),
]

def main():
    out, seen = {}, Counter()
    for lang in ("ja", "ko", "zh", "en"):
        rows, have = [], set()
        for printed, english, code, kind in EXTRA[lang]:
            if printed not in have:
                rows.append([printed, english, code, kind]); have.add(printed)
        for file in sorted(TERMS.glob(f"{lang}*.tsv")):
            for line in file.read_text(encoding="utf-8").splitlines():
                printed, english, code, kind = line.split("\t")
                if kind == "bad" or not english or printed in have or (lang, printed) in SKIP:
                    continue
                if not code and kind in ("additive", "sweetener"):
                    code = next((g for g, rx in GROUPS if re.search(rx, english, re.I)), "")
                have.add(printed); rows.append([printed, english, code, kind]); seen[code] += 1
        out[lang] = rows
        print(lang, len(rows))
    OUT.mkdir(parents=True, exist_ok=True)
    for lang, rows in out.items():
        (OUT / f"{lang}.json").write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    additives = ROOT / "data" / "additives.json"
    if additives.exists():
        info = json.loads(additives.read_text(encoding="utf-8"))
        missing = [c for c in seen if c and c not in info]
        print("codes without an explanation:", missing)
        (OUT / "additives.json").write_text(json.dumps(info, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

main()
