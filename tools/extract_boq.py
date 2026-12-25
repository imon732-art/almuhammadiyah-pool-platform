"""Extract the original BOQ workbook into structured JSON (no prices).
Usage: python3 tools/extract_boq.py <path-to-xlsm> <out.json>"""
import sys, json, re, openpyxl

SHEETS = [
    ("المتطلبات العامة", "GEN", "General Requirements"),
    ("الاعمال المدنية", "CIV", "Civil Works"),
    ("الأعمال المعمارية", "ARC", "Architectural Works"),
    ("الأعمال الكهربية ", "ELE", "Electrical Works"),
    ("الاعمال الميكانيكية", "MEC", "Mechanical Works"),
]
CODE = re.compile(r"^\d+([\-\.]\d+)*$")

def clean(v):
    return re.sub(r"[ \t]+", " ", str(v)).strip() if v is not None else ""

def main(src, out):
    wb = openpyxl.load_workbook(src, data_only=True)
    names = {ws.title.strip(): ws for ws in wb.worksheets}
    result = {"source": src.split("/")[-1], "title": clean(wb["BOQ-Cover"]["A10"].value),
              "durationDays": 120, "sheets": [], "items": [], "generalRequirements": [], "summary": []}
    for title, key, en in SHEETS:
        ws = names[title.strip()]
        result["sheets"].append({"key": key, "titleAr": ws.title.strip(), "titleEn": en, "rows": ws.max_row})
        if key == "GEN":
            for r in ws.iter_rows(min_row=4, values_only=True):
                txt = " ".join(clean(c) for c in r if c not in (None, "") and not isinstance(c, (int, float)))
                if len(txt) > 25: result["generalRequirements"].append(txt)
            continue
        cur = None; section = None; subsection = None; seq = 0; nocode = 0
        for row in ws.iter_rows(min_row=5):
            a, b, c, d = (row[i].value if len(row) > i else None for i in range(4))
            a, b, c = clean(a), clean(b), clean(c)
            if not (a or b): continue
            if a and CODE.match(a) and not c:
                # header row
                depth = len(re.split(r"[\-\.]", a))
                hdr = {"code": a, "titleAr": b}
                if depth <= 2: section = hdr; subsection = None
                else: subsection = hdr
                cur = None
                continue
            if a == "رقم البند" or b.startswith("(رقماً"): continue
            if a == "عام":
                result["generalRequirements"].append(f"[{key}] {b}"); cur = None; continue
            if c:  # priced line item
                seq += 1
                code = a if a else None
                if not code:
                    nocode += 1
                    code = f"{(cur or {}).get('code', key)}*{nocode}"
                qty = d if isinstance(d, (int, float)) else (float(d) if isinstance(d, str) and re.match(r"^[\d.]+$", d.strip()) else None)
                cur = {"id": f"{key}-{seq:03d}", "code": code, "originalCodeMissing": not a,
                       "sheet": key, "section": section, "subsection": subsection,
                       "descriptionAr": b, "unitAr": c, "quantity": qty}
                result["items"].append(cur)
            elif b and (b.startswith("اجمالي") or b.startswith("إجمالي")):
                continue
            elif b:
                if cur is not None: cur["descriptionAr"] += "\n" + b
                elif subsection is not None: subsection["titleAr"] += "\n" + b
                elif section is not None: section["titleAr"] += "\n" + b
    ws = names["GENERAL SUMMARY"]
    for r in ws.iter_rows(values_only=True):
        v = [clean(x) for x in r if x not in (None, "")]
        if v and CODE.match(v[0]): result["summary"].append({"code": v[0], "titleAr": v[1]})
    json.dump(result, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(result["items"]), "items;", {k: sum(1 for i in result["items"] if i["sheet"] == k) for _, k, _ in SHEETS})

main(sys.argv[1], sys.argv[2])
