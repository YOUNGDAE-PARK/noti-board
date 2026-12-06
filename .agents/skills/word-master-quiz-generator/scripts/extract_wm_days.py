#!/usr/bin/env python3
"""Extract target Days or words from Word_Master_수능2000.xlsx (Sheet1) with trim & duplicate check."""

import argparse
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path


def read_sheet1(xlsx_path: str):
    with zipfile.ZipFile(xlsx_path) as z:
        ns = {
            "m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
            "r": "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
        }
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}
        sst = []
        if "xl/sharedStrings.xml" in z.namelist():
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall("m:si", ns):
                sst.append(
                    "".join(
                        t.text or ""
                        for t in si.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                    )
                )
        sheet = wb.findall(".//m:sheet", ns)[0]
        rid = sheet.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
        target = "xl/" + rel_map[rid].lstrip("/")
        if target.startswith("xl/xl/"):
            target = target[3:]
        sroot = ET.fromstring(z.read(target))
        rows = []
        for row in sroot.findall(".//m:sheetData/m:row", ns):
            vals = []
            for c in row.findall("m:c", ns):
                t = c.attrib.get("t")
                v = c.find("m:v", ns)
                if t == "s" and v is not None:
                    vals.append(sst[int(v.text)])
                elif t == "inlineStr":
                    vals.append(
                        "".join(
                            x.text or ""
                            for x in c.iter("{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t")
                        )
                    )
                elif v is not None:
                    vals.append(v.text)
                else:
                    vals.append("")
            if any(x != "" for x in vals):
                rows.append(vals)
        return rows


def parse_days_arg(days_arg: str) -> set[str]:
    selected = set()
    for part in days_arg.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            start_s, end_s = part.split("-", 1)
            start_n = int(re.sub(r"\D", "", start_s))
            end_n = int(re.sub(r"\D", "", end_s))
            for n in range(start_n, end_n + 1):
                selected.add(f"Day {n:02d}")
        else:
            n = int(re.sub(r"\D", "", part))
            selected.add(f"Day {n:02d}")
    return selected


def find_existing_word_ids(repo_root: Path) -> set[str]:
    wm_dir = repo_root / "src" / "quiz" / "bank" / "wm"
    existing = set()
    if not wm_dir.exists():
        return existing
    for js_file in wm_dir.glob("WM-D*.js"):
        text = js_file.read_text(encoding="utf-8")
        for m in re.finditer(r"id:\s*'([^']+)'", text):
            existing.add(m.group(1))
    return existing


def main():
    parser = argparse.ArgumentParser(description="Extract Word Master Day/Word entries from xlsx.")
    parser.add_argument("--xlsx", required=True, help="Path to Word_Master_수능2000.xlsx")
    parser.add_argument("--days", help="Day numbers or ranges, e.g. '3' or '3-5' or '3,5'")
    parser.add_argument("--words", help="Comma-separated specific words to extract")
    parser.add_argument("--repo-root", default=".", help="Repository root for existing bank check")
    parser.add_argument("--json", action="store_true", help="Output JSON array")
    parser.add_argument("--out", help="Write output to file instead of stdout")
    args = parser.parse_args()

    if not args.days and not args.words:
        parser.error("Provide at least one of --days or --words")

    rows = read_sheet1(args.xlsx)[1:]
    day_filter = parse_days_arg(args.days) if args.days else None
    word_filter = (
        {w.strip().lower() for w in args.words.split(",") if w.strip()} if args.words else None
    )

    existing_ids = find_existing_word_ids(Path(args.repo_root))
    results = []
    for r in rows:
        if len(r) < 5:
            continue
        index_num = int(float(r[1]))
        day = r[2].strip()
        word = r[3].strip()
        meaning = r[4].strip()
        if day_filter and day not in day_filter:
            continue
        if word_filter and word.lower() not in word_filter:
            continue
        word_id = f"wm:{word.lower()}"
        day_num = int(re.sub(r"\D", "", day))
        results.append(
            {
                "index": index_num,
                "id": word_id,
                "setId": f"WM-D{day_num:02d}",
                "day": day,
                "word": word,
                "meaning": meaning,
                "alreadyInBank": word_id in existing_ids,
            }
        )

    if args.json:
        output_text = json.dumps(results, ensure_ascii=False, indent=2)
    else:
        lines = []
        for item in results:
            flag = " [EXISTS]" if item["alreadyInBank"] else ""
            lines.append(
                f"{item['index']:04d} | {item['setId']} | {item['day']} | {item['word']} | {item['meaning']}{flag}"
            )
        output_text = "\n".join(lines)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(output_text + "\n", encoding="utf-8")
        print(f"Extracted {len(results)} words -> {out_path}")
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(output_text)


if __name__ == "__main__":
    main()
