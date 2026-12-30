"""Adds nutrition table, heading and dictionary characters to the ones the reader may use in each language."""
import json, sys
from pathlib import Path
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parent.parent
EXTRA = {
    "ja": "栄養成分表示当たりあたり熱量エネルギーたんぱく質脂質飽和脂肪酸炭水化物糖質糖類食物繊維食塩相当量推定値この表示値は目安です本杯袋個枚包食原材料名内容量固形量賞味消費期限保存方法製造販売者所元輸入加工名称品種類別アルコール分一部に含むを使用上注意乳糖",
    "ko": "영양정보영양성분당총내용량나트륨탄수화물당류지방트랜스포화콜레스테롤단백질열량기준치에대한비율원재료명및함량소비유통기한보관방법제조원판매포장재질품목보고번호식품유형제품함유알레르기회제공유당",
    "zh": "营养成分表營養標示项目項目每份每毫升公克千焦大卡能量热熱蛋白质質脂肪饱和飽反式碳水化合物糖钠鈉膳食纤维纖維参考值參考百分比本包装含乳糖配料原料净含量淨重內容生产日期保质期贮存條条件产品标准号地址电话致敏过敏信息食用方法添加剂劑",
    "en": "",
}
path = ROOT / "public/models/charsets.json"
sets = json.loads(path.read_text(encoding="utf-8"))
for lang, extra in EXTRA.items():
    terms = json.loads((ROOT / f"src/data/{lang}.json").read_text(encoding="utf-8"))
    wanted = dict.fromkeys(extra + "".join(t[0] for t in terms))
    new = "".join(c for c in wanted if c not in sets[lang] and not c.isspace())
    sets[lang] += new
    print(lang, len(sets[lang]), "added", new)
path.write_text(json.dumps(sets, ensure_ascii=False), encoding="utf-8")
