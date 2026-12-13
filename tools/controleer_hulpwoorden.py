#!/usr/bin/env python3
"""Meld hulpwoorden in de vraagtekst van de speelbare vragen.

Alleen lezen: het script past geen data aan. Het telt per unieke vraag (NL-tekst)
hoeveel vragen een hulpwoord als "ongeveer", "minstens" of "afgerond" bevatten
(EN: "approximately", "at least", "rounded"), in de vraagtekst zelf, dus niet in de
uitleg. Regel: de vraag bevat geen hulpwoorden en geen bron of telwijze; het antwoord
is het getal uit de bron; nuance staat in de uitleg.

Gebruik:
    python tools/controleer_hulpwoorden.py            # samenvatting
    python tools/controleer_hulpwoorden.py --lijst    # ook elke vraag met treffer
    python tools/controleer_hulpwoorden.py --strikt   # exit 1 bij harde treffers

Categorieen:
    HARD    zeker hulpwoord (ongeveer, circa, ruwweg, afgerond, minstens, ...).
    CONTROLE  kan een hulpwoord zijn of een echte definitie zijn (maximaal, gemiddeld,
            meer dan, on average, at most); een mens beoordeelt dit.
    BRON    bron of telwijze in de vraag (volgens ..., officieel, according to).
    AFGEROND  antwoord wijkt licht af van een preciezer getal in het bronbewijs
            (alleen als docs/audit/content_catalog.json aanwezig is).
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

HARD_NL = [
    r"ongeveer", r"ruwweg", r"circa", r"ca\.", r"afgerond\w*", r"minstens",
    r"ten minste", r"hooguit", r"ten hoogste", r"bijna", r"zo['’]n", r"grofweg",
    r"bij benadering", r"naar schatting", r"geschatte?", r"ruim", r"krap",
    r"nagenoeg", r"vrijwel", r"rond (?=\d|het pre)",
]
CHECK_NL = [r"maximaal", r"minimaal", r"gemiddeld\w*", r"meer dan", r"doorgaans", r"meestal", r"typisch\w*"]
BRON_NL = [r"volgens"]

HARD_EN = [
    r"approximately", r"approx\.?", r"roughly", r"about(?=\s+(?:how|\d))", r"about\s*\?",
    r",\s*about\b", r"around(?=\s+(?:\d|the pre))", r"at least", r"rounded", r"nearly",
    r"almost", r"circa", r"estimated", r"estimate", r"just over", r"close to",
]
CHECK_EN = [r"at most", r"on average", r"over(?=\s+how)", r"more than", r"up to", r"minimum", r"maximum", r"typically"]
BRON_EN = [r"according to"]


def compile_all(patterns):
    return re.compile(r"(?<!\w)(?:" + "|".join(patterns) + r")(?!\w)", re.I)


RX = {
    ("HARD", "nl"): compile_all(HARD_NL), ("CONTROLE", "nl"): compile_all(CHECK_NL),
    ("BRON", "nl"): compile_all(BRON_NL),
    ("HARD", "en"): compile_all(HARD_EN), ("CONTROLE", "en"): compile_all(CHECK_EN),
    ("BRON", "en"): compile_all(BRON_EN),
}


def load_js(rel, var):
    text = (ROOT / rel).read_text(encoding="utf-8")
    start = text.index(var)
    start = text.index("=", start) + 1
    return json.loads(text[start:].strip().rstrip(";").strip())


def collect():
    """Geeft {sleutel: {nl, en, modes, answer}} voor de speelbare vragen."""
    trans = load_js("data/netto_translations_en.js", "window.NETTO_TRANSLATIONS_EN")
    out = {}

    def add(nl, en, mode, answer):
        key = (nl or en or "").strip()
        if not key:
            return
        item = out.setdefault(key, {"nl": nl, "en": [], "modes": set(), "answers": set()})
        if en and en not in item["en"]:
            item["en"].append(en)
        item["modes"].add(mode)
        item["answers"].add(answer)

    for p in load_js("data/netto_race_pool.js", "window.NETTO_RACE_POOL"):
        for i in (1, 2, 3):
            nl = p.get(f"q{i}_label")
            add(nl, trans.get(nl), "race", p.get(f"q{i}_answer"))
    for p in load_js("data/netto_breinkrakers.js", "window.NETTO_BREINKRAKERS"):
        for i in (1, 2, 3, 4):
            q = p.get(f"q{i}") or {}
            nl = q.get("label")
            add(nl, trans.get(nl), "breinkrakers", q.get("answer"))
    fp = load_js("data/netto_frontend_puzzles.js", "window.NETTO_REBUILT_PUZZLES")
    for mode in ("library", "connection"):
        review = fp.get(f"{mode}_review") or {}
        for p in fp.get(mode) or []:
            for i in (1, 2, 3):
                en = p.get(f"q{i}_label")
                nl = (review.get(en) or {}).get("original")
                add(nl, en, mode, p.get(f"q{i}_answer"))
    legendary = ROOT / "puzzels/legendary/selectie_ronde2.json"
    if legendary.exists():
        for p in json.loads(legendary.read_text(encoding="utf-8")).get("puzzles", []):
            for q in p.get("questions", []):
                add(q.get("question_nl"), q.get("question_en"), "legendary-r2", q.get("answer"))
    return out


def number_tokens(text):
    """Getallen uit een bewijszin, met punt/komma/spatie als duizendtalscheiding."""
    found = []
    for m in re.finditer(r"\d[\d.,  ]*\d|\d", text or ""):
        raw = m.group(0).replace(" ", " ")
        for cand in {raw.replace(".", "").replace(",", "").replace(" ", ""),
                     raw.replace(" ", "").replace(",", ".")}:
            try:
                found.append(float(cand))
            except ValueError:
                pass
    return found


def catalog_evidence():
    path = ROOT / "docs/audit/content_catalog.json"
    if not path.exists():
        return {}
    ev = {}
    for q in json.loads(path.read_text(encoding="utf-8")).get("questions", []):
        texts = [o.get("evidence") for o in q.get("observations", []) if o.get("evidence")]
        if texts:
            ev[q["question_nl"]] = " ".join(texts)
    return ev


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--lijst", action="store_true", help="toon elke vraag met een treffer")
    ap.add_argument("--strikt", action="store_true", help="exit 1 als er harde treffers zijn")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    questions = collect()
    evidence = catalog_evidence()
    totals = {"HARD": 0, "CONTROLE": 0, "BRON": 0, "AFGEROND": 0}
    word_counts = {}
    lang_totals = {"nl": 0, "en": 0}
    rows = []
    for key, q in sorted(questions.items()):
        hits = {}
        for (cat, lang), rx in RX.items():
            text = q["nl"] if lang == "nl" else " | ".join(q["en"])
            for m in rx.finditer(text or ""):
                hits.setdefault(cat, []).append(f"{lang}:{m.group(0).lower()}")
        answers = [a for a in q["answers"] if isinstance(a, (int, float)) and a]
        if answers and evidence.get(q["nl"]):
            for a in answers:
                precise = [n for n in number_tokens(evidence[q["nl"]])
                           if n != a and abs(n - a) / abs(a) <= 0.05 and abs(n - a) >= 0.5]
                jaarvraag = re.search(r"(welk jaar|in what year|which year)", key + " " + " ".join(q["en"]), re.I)
                if precise and a % 10 == 0 and a >= 100 and not jaarvraag:
                    hits.setdefault("AFGEROND", []).append(f"antwoord {a:g} vs bron {precise[0]:g}")
                    break
        for lang in ("nl", "en"):
            if any(w.startswith(lang + ":") for w in hits.get("HARD", [])):
                lang_totals[lang] += 1
        for cat, words in hits.items():
            totals[cat] += 1
            for w in set(words):
                word_counts[(cat, w)] = word_counts.get((cat, w), 0) + 1
        if hits:
            rows.append((key, q, hits))

    print(f"Speelbare unieke vragen: {len(questions)}")
    print(f"  harde hulpwoorden in de vraagtekst : {totals['HARD']}"
          f" (NL: {lang_totals['nl']}, EN: {lang_totals['en']})")
    print(f"  te beoordelen (maximaal, gemiddeld, meer dan, ...) : {totals['CONTROLE']}")
    print(f"  bron of telwijze in de vraag       : {totals['BRON']}")
    print(f"  mogelijk afgerond antwoord (bewijs preciezer): {totals['AFGEROND']}")
    print("Per woord:")
    for (cat, w), n in sorted(word_counts.items(), key=lambda kv: (kv[0][0], -kv[1])):
        print(f"  {cat:9} {w:28} {n}")
    if args.lijst:
        print()
        for key, q, hits in rows:
            flat = "; ".join(f"{c}={','.join(w)}" for c, w in hits.items())
            print(f"- [{'/'.join(sorted(q['modes']))}] {key}\n    {flat}")
    return 1 if args.strikt and totals["HARD"] else 0


if __name__ == "__main__":
    sys.exit(main())
