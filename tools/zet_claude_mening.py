#!/usr/bin/env python3
"""Zet de review van Claude (keuring.claude_mening) bij vragen uit een export.

Gebruik:
  python tools/zet_claude_mening.py <export.json> --toon
      Laat zien welke vragen op Claude wachten (stap "fix") en echt aandacht
      vragen: een aanpas-label, een opmerking of Twijfel. Daarna, kort, de
      vragen uit Final selection waarbij de eigenaar "Laat Claude meekijken"
      koos (export-veld "meekijken"): snel nalezen, zonder bronnen.
  python tools/zet_claude_mening.py <export.json> [meningen.json]
      Schrijft de reviews weg.

Vragen die de eigenaar gewoon goedkeurde (oke/goed/fantastisch, zonder
opmerking en zonder aanpas-label) krijgen vanzelf "goed": daar kijkt Claude
niet inhoudelijk naar. Meekijk-vragen die niet in meningen.json staan krijgen
ook "goed": zet er alleen de vragen in waar iets mee is. Alle andere vragen
moeten in meningen.json staan:

  { "<bestand>/<id>": { "oordeel": "goed|twijfel|afkeuren", "tekst": "...",
      "nl": "nieuwe vraag", "en": "new question", "aanpassing": "wat er veranderde",
      "foto": true, "uitleg_en": "...", "uitleg_nl": "...",
      "begrip": { "term": "...", "aliassen": ["..."], "nl": "...", "en": "..." } } }

Alleen "oordeel" en "tekst" zijn verplicht. Bij "nl" of "en" bewaart het script
de oude zin in vorige_vraag en zet het keuring.aangepast_op.

Bij elke review komt claude_mening.voor = {oordeel, opmerking, labels}: de
versie van het oordeel van de eigenaar die Claude zag. Verandert de eigenaar
daarna iets, dan weet keuren.html dat deze review niet meer geldt.
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "feiten" / "kandidaten"
FIX = {"stippellijn", "te_lang", "herformuleren", "eenheid_weg", "onduidelijk", "bron"}
GOED = {"oke", "goed", "fantastisch"}


def load(path: Path):
    raw = path.read_bytes()
    data = json.loads(raw.decode("utf-8"))
    questions = data if isinstance(data, list) else data.get("questions") or next(v for v in data.values() if isinstance(v, list))
    return data, questions, b"\r\n" in raw


def save(path: Path, data, crlf: bool) -> None:
    out = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if crlf:
        out = out.replace("\n", "\r\n")
    path.write_bytes(out.encode("utf-8"))


def plain(it: dict) -> bool:
    """Gewoon goedgekeurd: niets gevraagd aan Claude."""
    return it["oordeel"] in GOED and not (it.get("opmerking") or "").strip() and not (FIX & set(it.get("labels") or []))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("export")
    ap.add_argument("meningen", nargs="?")
    ap.add_argument("--toon", action="store_true", help="alleen tonen wat aandacht vraagt")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    export = json.loads(Path(args.export).read_text(encoding="utf-8"))
    look = set(export.get("meekijken") or [])
    items = [it for it in export["beoordelingen"]
             if it.get("stap") == "fix" or (it["vraag_id"] in look and it.get("stap") == "herkeur" and plain(it))]
    meningen = json.loads(Path(args.meningen).read_text(encoding="utf-8")) if args.meningen else {}
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    files: dict[str, tuple] = {}

    def question(vraag_id: str):
        stem, _, qid = vraag_id.partition("/")
        if stem not in files:
            path = DIR / f"{stem}.json"
            if not path.exists():
                return None
            data, questions, crlf = load(path)
            files[stem] = (path, data, crlf, {q["id"]: q for q in questions})
        return files[stem][3].get(qid)

    if args.toon:
        todo = [it for it in items if not plain(it)]
        quick = [it for it in items if it["vraag_id"] in look and it.get("stap") == "herkeur"]
        print(f"{len(items)} wachten op Claude: {len(todo)} vragen aandacht, {len(quick)} meekijken (snel, zonder bronnen), "
              f"{len(items) - len(todo) - len(quick)} gaan vanzelf door.\n")
        for it in todo:
            q = question(it["vraag_id"]) or {}
            k = q.get("keuring", {})
            print(f"## {it['vraag_id']}  [{it['oordeel']}]  labels: {', '.join(it.get('labels') or []) or '-'}")
            print(f"   jij: {it.get('opmerking') or '-'}")
            print(f"   NL: {q.get('question_nl')}")
            print(f"   EN: {q.get('question_en')}")
            print(f"   antwoord: {q.get('answer')} {q.get('unit') or ''} | bronzin: {k.get('brongetal') or q.get('evidence_nl') or '-'}")
            print(f"   bron: {q.get('source_url') or '-'}\n")
        if quick:
            print("## Meekijken: alleen wat niet goed is hoeft in meningen.json\n")
        for it in quick:
            q = question(it["vraag_id"]) or {}
            print(f"- {it['vraag_id']}  = {q.get('answer')} {q.get('unit') or ''}")
            print(f"    {q.get('question_nl')}")
            print(f"    {q.get('question_en')}")
        return 0

    missing = [it["vraag_id"] for it in items if not plain(it) and it["vraag_id"] not in meningen]
    if missing:
        print("Deze vragen vragen aandacht maar staan niet in meningen.json:")
        for m in missing:
            print("  ", m)
        return 1

    counts = {"goed": 0, "twijfel": 0, "afkeuren": 0}
    auto = changed = 0
    new_terms: list[dict] = []
    for it in items:
        q = question(it["vraag_id"])
        if not q:
            print(f"ONTBREEKT: {it['vraag_id']}")
            continue
        m = meningen.get(it["vraag_id"])
        if m is None:
            m = {"oordeel": "goed", "tekst": ""}
            auto += 1
        oordeel = m["oordeel"]
        if oordeel not in counts:
            print(f"FOUT: onbekend oordeel {oordeel!r} bij {it['vraag_id']}")
            return 1
        counts[oordeel] += 1
        k = q.setdefault("keuring", {})
        k["claude_mening"] = {
            "eens": oordeel == "goed", "oordeel": oordeel, "tekst": m.get("tekst", ""), "op": now,
            "voor": {"oordeel": it["oordeel"], "opmerking": it.get("opmerking") or "", "labels": it.get("labels") or []},
        }
        if "nl" in m or "en" in m:
            q["vorige_vraag"] = {"nl": q.get("question_nl"), "en": q.get("question_en"), "herschreven_op": now}
            if "nl" in m:
                q["question_nl"] = m["nl"]
            if "en" in m:
                q["question_en"] = m["en"]
            k["aangepast_op"] = now
            k["aanpassing"] = m.get("aanpassing", "zin aangepast")
            changed += 1
        if m.get("begrip"):  # stippellijn: {term, aliassen?, nl, en} komt in feiten/begrippen.json
            new_terms.append(m["begrip"])
        if m.get("foto") or m.get("begrip"):
            q["uitleg_of_foto"] = True
        if "uitleg_nl" in m:
            q["explanation_nl"] = m["uitleg_nl"]
        if "uitleg_en" in m:
            q["explanation_en"] = m["uitleg_en"]

    for path, data, crlf, _ in files.values():
        save(path, data, crlf)
    if new_terms:
        bp = ROOT / "feiten" / "begrippen.json"
        raw = bp.read_bytes()
        book = json.loads(raw.decode("utf-8"))
        have = {t["term"].lower() for t in book["begrippen"]}
        added = [t for t in new_terms if t["term"].lower() not in have]
        book["begrippen"].extend(added)
        save(bp, book, b"\r\n" in raw)
        print(f"{len(added)} begrippen met stippellijn toegevoegd.")
    print(f"{sum(counts.values())} reviews gezet ({now}): {counts['goed']} goed (waarvan {auto} vanzelf), "
          f"{counts['twijfel']} twijfel, {counts['afkeuren']} afkeuren; {changed} zinnen aangepast.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
