#!/usr/bin/env python3
"""Controleer kandidaatvragen zonder de bestanden te wijzigen."""
import argparse
import importlib.util
import json
import re
import sys
import tempfile
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KANDIDATEN = ROOT / "feiten" / "kandidaten"

spec = importlib.util.spec_from_file_location("controleer_hulpwoorden", Path(__file__).with_name("controleer_hulpwoorden.py"))
hulpwoorden = importlib.util.module_from_spec(spec)
spec.loader.exec_module(hulpwoorden)

BRON_EXTRA_NL = re.compile(r"(?<!\w)(?:officieel)(?!\w)", re.I)
BRON_EXTRA_EN = re.compile(r"(?<!\w)(?:officially)(?!\w)", re.I)
TIJD = re.compile(r"(?<!\w)(?:miljoen\s+jaar|miljard\s+jaar|million\s+years?|billion\s+years?)(?!\w)", re.I)
WOORDEN = re.compile(r"[a-z]{5,}")
OPERATORS = {"+": lambda a, b: a + b, "-": lambda a, b: a - b, "−": lambda a, b: a - b,
             "×": lambda a, b: a * b, "*": lambda a, b: a * b,
             "÷": lambda a, b: a / b if b else None, "/": lambda a, b: a / b if b else None}
OPERATOR_KIND = {"+": "+", "-": "-", "−": "-", "×": "*", "*": "*", "÷": "/", "/": "/"}


def load_questions(data):
    # Puzzelvragen zijn verkorte verwijzingen zonder id en bron; de volledige
    # kandidaatrecords staan in de bovenliggende questions-lijst.
    return list(data) if isinstance(data, list) else list(data.get("questions", []))


def rejected(q):
    return "afgekeur" in str((q.get("keuring") or {}).get("oordeel", "")).lower()


def approved(q):
    return "goedgekeur" in str((q.get("keuring") or {}).get("oordeel", "")).lower() and not rejected(q)


def norm(text):
    return " ".join(re.findall(r"\w+", str(text or "").casefold()))


def keywords(text):
    return set(WOORDEN.findall(norm(text)))


def validate(path, data):
    errors = []
    warnings = []
    questions = load_questions(data)
    seen = set()
    for q in questions:
        qid = q.get("id", "(zonder id)")
        for field in ("id", "question_en", "question_nl", "answer", "source_url"):
            if field not in q or q[field] is None or q[field] == "":
                errors.append(f"{qid}: verplicht veld ontbreekt: {field}")
        if "answer" in q and (isinstance(q["answer"], bool) or not isinstance(q["answer"], int)):
            errors.append(f"{qid}: answer moet een heel getal zijn")
        if q.get("id"):
            if q["id"] in seen:
                errors.append(f"{qid}: dubbel id binnen bestand")
            seen.add(q["id"])
        if q.get("source_url") and not str(q["source_url"]).startswith("http"):
            errors.append(f"{qid}: source_url begint niet met http")
        if not rejected(q):
            for lang, field in (("nl", "question_nl"), ("en", "question_en")):
                txt = str(q.get(field, ""))
                if hulpwoorden.RX[("HARD", lang)].search(txt):
                    errors.append(f"{qid}: hard hulpwoord in {field}")
                if hulpwoorden.RX[("BRON", lang)].search(txt) or (BRON_EXTRA_NL if lang == "nl" else BRON_EXTRA_EN).search(txt):
                    errors.append(f"{qid}: bron of telwijze in {field}")
                if TIJD.search(txt):
                    errors.append(f"{qid}: vraag over miljoenen of miljarden jaren in {field}")
    if isinstance(data, dict):
        for puzzle in data.get("puzzles", []):
            qs = puzzle.get("questions", [])
            pid = puzzle.get("id", "(puzzel zonder id)")
            if len(qs) != 3:
                errors.append(f"{pid}: puzzel moet precies drie vragen hebben")
                continue
            vals = [q.get("answer") for q in qs]
            if not all(isinstance(v, int) and not isinstance(v, bool) for v in vals):
                errors.append(f"{pid}: puzzelantwoorden moeten gehele getallen zijn")
                continue
            op = puzzle.get("operator")
            fn = OPERATORS.get(op)
            correct = fn(vals[0], vals[1]) if fn else None
            if op in ("÷", "/") and correct is not None and correct != int(correct):
                correct = None
            if correct is None or correct != vals[2]:
                errors.append(f"{pid}: puzzelsom klopt niet")
            calc_text = puzzle.get("calculation", puzzle.get("equation", ""))
            calc = re.fullmatch(r"\s*(-?\d+)\s*([+\-−×*÷/])\s*(-?\d+)\s*=\s*(-?\d+)\s*", str(calc_text))
            calc_ok = bool(calc and (int(calc.group(1)), OPERATOR_KIND[calc.group(2)], int(calc.group(3)), int(calc.group(4))) ==
                           (vals[0], OPERATOR_KIND.get(op), vals[1], vals[2]))
            if not calc_ok:
                errors.append(f"{pid}: calculation komt niet overeen met de drie antwoorden")
    approved_without_fun = [q.get("id", "(zonder id)") for q in questions if approved(q) and "plezier" not in (q.get("keuring") or {})]
    warnings.extend(f"{qid}: goedgekeurd maar zonder plezier" for qid in approved_without_fun)
    return questions, errors, warnings


def js_json(rel, var):
    text = (ROOT / rel).read_text(encoding="utf-8")
    start = text.index(var)
    start = text.index("=", start) + 1
    return json.loads(text[start:].strip().rstrip(";").strip())


def playable_questions():
    """Lees speelbankbestanden met dezelfde JSON-extractiemethode als de bestaande controle."""
    pools = []
    trans_path = ROOT / "data/netto_translations_en.js"
    trans = js_json("data/netto_translations_en.js", "window.NETTO_TRANSLATIONS_EN") if trans_path.exists() else {}
    if (ROOT / "data/netto_race_pool.js").exists():
        for p in js_json("data/netto_race_pool.js", "window.NETTO_RACE_POOL"):
            for i in (1, 2, 3):
                nl = p.get(f"q{i}_label"); pools.append({"question_nl": nl, "question_en": trans.get(nl), "answer": p.get(f"q{i}_answer")})
    if (ROOT / "data/netto_breinkrakers.js").exists():
        for p in js_json("data/netto_breinkrakers.js", "window.NETTO_BREINKRAKERS"):
            for i in (1, 2, 3, 4):
                q = p.get(f"q{i}") or {}; pools.append({"question_nl": q.get("label"), "answer": q.get("answer")})
    fp = ROOT / "data/netto_frontend_puzzles.js"
    if fp.exists():
        data = js_json("data/netto_frontend_puzzles.js", "window.NETTO_REBUILT_PUZZLES")
        for mode in ("daily", "library", "connection"):
            review = data.get(f"{mode}_review") or {}
            for p in data.get(mode) or []:
                for i in (1, 2, 3):
                    en = p.get(f"q{i}_label"); nl = (review.get(en) or {}).get("original")
                    pools.append({"question_nl": nl, "question_en": en, "answer": p.get(f"q{i}_answer")})
    practice = ROOT / "data/netto_practice_puzzles.js"
    if practice.exists():
        # Dit bestand gebruikt JavaScript-objectsyntaxis (ongquote keys), dus
        # het is geen JSON. Lees alleen de vaste qN_label/answer-velden uit.
        source = practice.read_text(encoding="utf-8")
        for block in re.findall(r"\{([^{}]+)\}", source):
            for i in (1, 2, 3):
                en = re.search(rf"q{i}_label:'([^']*)'", block)
                nl = re.search(rf"q{i}_label_nl:'([^']*)'", block)
                answer = re.search(rf"q{i}_answer:(-?\d+)", block)
                if en or nl:
                    pools.append({"question_en": en.group(1) if en else None,
                                  "question_nl": nl.group(1) if nl else None,
                                  "answer": int(answer.group(1)) if answer else None})
    for rel in ("puzzels/legendary/selectie.json", "puzzels/legendary/selectie_ronde2.json"):
        path = ROOT / rel
        if path.exists():
            val = json.loads(path.read_text(encoding="utf-8"))
            for p in val.get("puzzles", []): pools.extend(p.get("questions", []))
    return pools


def selftest():
    q = {"id": "test-1", "question_en": "How many approximately cats?", "question_nl": "Hoeveel katten?", "answer": 2, "source_url": "https://example.test"}
    data = {"questions": [q, dict(q)], "puzzles": [{"id": "p", "operator": "+", "calculation": "2 + 3 = 9", "questions": [dict(q, id="a", answer=2), dict(q, id="b", answer=3), dict(q, id="c", answer=9)]}]}
    _, errors, _ = validate(Path("zelftest.json"), data)
    assert any("hulpwoord" in e for e in errors), errors
    assert any("puzzelsom" in e for e in errors), errors
    assert any("dubbel id" in e for e in errors), errors
    print("Zelftest geslaagd: hulpwoord, foute som en dubbel id gevonden.")


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("bestanden", nargs="*", help="bestanden in feiten/kandidaten (standaard: allemaal)")
    ap.add_argument("--strikt", action="store_true", help="waarschuwingen tellen ook als fout")
    ap.add_argument("--zelftest", action="store_true", help="voer ingebouwde zelftest uit")
    args = ap.parse_args()
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if args.zelftest:
        selftest()
        return 0
    paths = [Path(p).resolve() if Path(p).is_absolute() else ((ROOT / p).resolve() if (ROOT / p).exists() else (KANDIDATEN / p).resolve()) for p in args.bestanden] if args.bestanden else sorted(KANDIDATEN.glob("*.json"))
    all_questions = []
    records = []
    failed = False
    for path in paths:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            records.append((path.name, [], [f"ongeldige JSON of bestand niet leesbaar: {exc}"], [])); failed = True; continue
        questions, errors, warnings = validate(path, data)
        records.append((path.name, questions, errors, warnings))
        all_questions.extend((path.name, q) for q in questions)
        failed |= bool(errors)
    # Dubbele ids/puzzels zijn per bestand gemeld; inhoudsduplicaten over bestanden heen zijn waarschuwingen.
    candidates = [(name, q) for name, q in all_questions if not rejected(q)]
    cand_cache = [(name, q, keywords(q.get("question_en"))) for name, q in candidates]
    for idx, (name, q, words) in enumerate(cand_cache):
        for other_name, other, other_words in cand_cache[idx + 1:]:
            if name == other_name or q.get("answer") != other.get("answer"):
                continue
            shared = words & other_words
            if q.get("source_url") == other.get("source_url") or len(shared) >= 2:
                msg = f"mogelijk duplicaat: {q.get('id')} ({name}) en {other.get('id')} ({other_name})"
                target = next(i for i, r in enumerate(records) if r[0] == name)
                if msg not in records[target][3]: records[target][3].append(msg)
    bank = playable_questions()
    bank_exact = set()
    bank_answer_words = defaultdict(list)
    for p in bank:
        for field in ("question_nl", "question_en"):
            key = norm(p.get(field))
            if key: bank_exact.add(key)
        if isinstance(p.get("answer"), int) and not isinstance(p.get("answer"), bool):
            bank_answer_words[p["answer"]].append(keywords(p.get("question_en")))
    index_by_name = {r[0]: r for r in records}
    for name, q, words in cand_cache:
        exact = any(norm(q.get(f)) in bank_exact for f in ("question_nl", "question_en") if q.get(f))
        same_answer = isinstance(q.get("answer"), int) and not isinstance(q.get("answer"), bool)
        similar = same_answer and any(len(words & other_words) >= 2 for other_words in bank_answer_words.get(q["answer"], []))
        if exact or similar:
            index_by_name[name][3].append(f"mogelijk duplicaat met speelbank: {q.get('id')}")
    total_q = total_ok = total_strong = total_rejected = total_unreviewed = 0
    for name, qs, errors, warnings in records:
        ok = sum(not rejected(q) for q in qs)
        strong = sum(approved(q) and isinstance((q.get("keuring") or {}).get("plezier"), int) and (q.get("keuring") or {}).get("plezier", 0) >= 4 for q in qs)
        rej = sum(rejected(q) for q in qs)
        unreviewed = sum(not q.get("keuring") for q in qs)
        total_q += len(qs); total_ok += ok; total_strong += strong; total_rejected += rej; total_unreviewed += unreviewed
        print(f"{name}: {len(qs)} vragen, bruikbaar {ok}, sterk met plezier ≥ 4 {strong}, afgekeurd {rej}, zonder keuring {unreviewed}")
        for e in errors: print(f"  FOUT {e}")
        for w in warnings: print(f"  WAARSCHUWING {w}")
        failed |= bool(warnings) and args.strikt
    print(f"TOTAAL: {total_q} vragen, bruikbaar {total_ok}, sterk met plezier ≥ 4 {total_strong}, afgekeurd {total_rejected}, zonder keuring {total_unreviewed}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
