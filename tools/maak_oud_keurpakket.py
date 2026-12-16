#!/usr/bin/env python3
"""Zet vragen uit de oude vragenbank in pakketten om te keuren.

De oude vragenbank (Excel, Library, Connection, Race, Breinkrakers) staat
samengevat in docs/audit/content_catalog.json. Die vragen zijn nooit door de
nieuwe keuring gegaan. Dit script knipt ze in pakketten van 40 per categorie
en zet een pakket pas in feiten/kandidaten/ als iemand eraan begint, zodat er
geen ongekeurde bestanden in de vragenbank komen.

Gebruik:
  python tools/maak_oud_keurpakket.py --lijst
      Toont alle pakketten en welke al in feiten/kandidaten/ staan.
  python tools/maak_oud_keurpakket.py --pakket 7
      Schrijft pakket 7 naar feiten/kandidaten/oud_07_<categorie>.json
      (zonder keuring). Daarna keurt de agent elke vraag in dat bestand.

Vragen die al in feiten/kandidaten/ staan (zelfde Nederlandse of Engelse zin)
worden overgeslagen. De pakketindeling ligt vast zolang content_catalog.json
niet verandert.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "docs" / "audit" / "content_catalog.json"
KANDIDATEN = ROOT / "feiten" / "kandidaten"
SIZE = 40


def norm(text) -> str:
    text = unicodedata.normalize("NFKC", str(text or "")).lower()
    return re.sub(r"[\s?.!]+", " ", text).strip()


def slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "_", text).strip("_")[:30] or "overig"


def existing_texts() -> set[str]:
    seen = set()
    for path in KANDIDATEN.glob("*.json"):
        if path.name.startswith("oud_"):
            continue
        data = json.loads(path.read_text(encoding="utf-8"))
        qs = data if isinstance(data, list) else data.get("questions", [])
        for q in qs:
            for key in ("question_nl", "question_en"):
                if q.get(key):
                    seen.add(norm(q[key]))
            for old in (q.get("vorige_vraag") or {}, (q.get("keuring") or {}).get("oud") or {}):
                for key in ("nl", "en", "question_nl", "question_en"):
                    if old.get(key):
                        seen.add(norm(old[key]))
    return seen


def pick(obs: list[dict], key: str):
    # Het Excelblad is de redactionele bron; daarna de speelversies.
    order = {"review_workbook": 0, "editorial_selection": 1, "generated_public_data": 2}
    for o in sorted(obs, key=lambda o: order.get(o.get("kind"), 9)):
        if o.get(key):
            return o[key]
    return None


def packages():
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    by_cat: dict[str, list[dict]] = defaultdict(list)
    for rec in catalog["questions"]:
        obs = rec["observations"]
        by_cat[pick(obs, "category") or "Overig"].append(rec)
    # Kleine categorieën samen in één gemengd pakket.
    small = [c for c in by_cat if len(by_cat[c]) < 15]
    if len(small) > 1:
        by_cat["Gemengd"] = [r for c in small for r in by_cat.pop(c)]
    out = []
    for cat in sorted(by_cat, key=lambda c: (-len(by_cat[c]), c)):
        recs = sorted(by_cat[cat], key=lambda r: r["catalog_id"])
        parts = -(-len(recs) // SIZE)
        step = -(-len(recs) // parts)  # gelijk verdeeld: 121 wordt 4 x 30, niet 3 x 40 + 1
        for i in range(0, len(recs), step):
            out.append((cat, recs[i:i + step]))
    return out


def to_question(rec: dict) -> dict:
    obs = rec["observations"]
    sid = pick(obs, "source_id")
    q = {
        "id": f"oud-{sid}" if sid else f"oud-{rec['catalog_id'].removeprefix('text-')}",
        "question_en": pick(obs, "question_en") or "",
        "question_nl": rec["question_nl"],
        "answer": rec["answers"][0] if rec["answers"] else None,
        "unit": "",
        "category": pick(obs, "category") or "",
        "why_uncertain": "",
        "source_url": pick(obs, "source") or "",
        "checked_on": "",
        "evidence_nl": pick(obs, "evidence") or "",
        "herkomst": {
            "catalog_id": rec["catalog_id"],
            "plekken": rec["locations"],
            "in_spel": bool(rec["active_in_inventoried_modes"]),
        },
    }
    warning = pick(obs, "recorded_warning")
    if warning:
        q["herkomst"]["oude_waarschuwing"] = warning
    return q


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--lijst", action="store_true")
    ap.add_argument("--pakket", type=int)
    args = ap.parse_args()

    pk = packages()
    done = {int(p.name[4:6]) for p in KANDIDATEN.glob("oud_[0-9][0-9]_*.json")}
    if args.lijst or args.pakket is None:
        total = 0
        for n, (cat, recs) in enumerate(pk, 1):
            total += len(recs)
            print(f"{n:2d}  {'KLAAR/BEZIG' if n in done else 'open':11s}  {len(recs):2d}  {cat}")
        print(f"\n{len(pk)} pakketten, {total} vragen (voor het weglaten van dubbele).")
        return 0

    if not 1 <= args.pakket <= len(pk):
        print(f"Pakket {args.pakket} bestaat niet (1 t/m {len(pk)}).")
        return 1
    if args.pakket in done:
        print(f"Pakket {args.pakket} staat al in feiten/kandidaten/.")
        return 1
    cat, recs = pk[args.pakket - 1]
    seen = existing_texts()
    qs, skipped, ids = [], 0, set()
    for rec in recs:
        q = to_question(rec)
        if norm(q["question_nl"]) in seen or (q["question_en"] and norm(q["question_en"]) in seen):
            skipped += 1
            continue
        while q["id"] in ids:
            q["id"] += "b"
        ids.add(q["id"])
        qs.append(q)
    path = KANDIDATEN / f"oud_{args.pakket:02d}_{slug(cat)}.json"
    data = {
        "theme": cat,
        "checked_on": date.today().isoformat(),
        "source_note": f"Oude vragenbank, pakket {args.pakket} (uit docs/audit/content_catalog.json); nog niet gekeurd.",
        "questions": qs,
    }
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{path.relative_to(ROOT)}: {len(qs)} vragen ({skipped} overgeslagen: staan al in de vragenbank).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
