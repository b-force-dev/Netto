#!/usr/bin/env python3
"""Alle mogelijke puzzels uit de definitieve vragen, voor agents (zelfde regels als de Vragenbank).

Gebruik:
  python tools/puzzel_kandidaten.py                 beste 40 puzzels (één per drietal)
  python tools/puzzel_kandidaten.py --top 200 --op ×
  python tools/puzzel_kandidaten.py --met <vraagsleutel of woord>
  python tools/puzzel_kandidaten.py --json uit.json  alles als JSON (om zelf te filteren)
  python tools/puzzel_kandidaten.py --controleer     toets puzzels/claude_voorstel.json

Een vraagsleutel is `<bestand zonder .json>/<id>`, net als in de Vragenbank. De
puzzelsleutel is `puzzel:<A>|<teken>|<B>|<C>`; bij + en × staat de kleinste sleutel
vooraan. Vragen die al in een definitieve puzzel zitten (puzzels/definitief.json)
doen niet mee. De regels staan in docs/puzzels_maken.md.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KANDIDATEN = ROOT / "feiten" / "kandidaten"
VOORSTEL = ROOT / "puzzels" / "claude_voorstel.json"
DEFINITIEF = ROOT / "puzzels" / "definitief.json"
OPS = {"+": lambda a, b: a + b, "−": lambda a, b: a - b, "×": lambda a, b: a * b,
       "÷": lambda a, b: a // b if b and a % b == 0 else None}
STOP = set("""about after again against although among around because before being between could does during every
first from have having many much number other over since some than that their there these they this those through
total under until were what when where which while whose will with within without would world whole ever most more
only each into also then them been official officially originally exactly approximately theres often weigh weighs
metres meters recorded record records grams heaviest kilometres deepest oldest tallest second seconds largest biggest
smallest fastest longest highest people great above below centimetres millimetres kilograms measured built standard
reach heavy hours minutes years known point level published height length weight long tall single place holds""".split())
THEMA = {'aardrijkskunde_europa': 'Aardrijkskunde', 'aardrijkskunde_wereld': 'Aardrijkskunde', 'geografie': 'Aardrijkskunde', 'dagelijks_leven': 'Dagelijks leven', 'huis_spullen': 'Dagelijks leven', 'kleding': 'Dagelijks leven', 'school_kantoor': 'Dagelijks leven', 'gewone_dingen': 'Dagelijks leven', 'economie_geld': 'Dagelijks leven', 'dieren': 'Dieren', 'eten_drinken': 'Eten & drinken', 'feestdagen': 'Feestdagen', 'kerst_winter': 'Feestdagen', 'bouwwerken': 'Gebouwen', 'gebouwen_en_infrastructuur': 'Gebouwen', 'pretparken_tunnels': 'Gebouwen', 'gemengd': 'Gemengd', 'overig': 'Gemengd', 'eten_lichaam_dieren': 'Gemengd', 'achter_de_schermen': 'Gemengd', 'dieren_eten': 'Gemengd', 'lichaam_uitvindingen': 'Gemengd', 'plekken_voorwerpen': 'Gemengd', 'sport_natuur': 'Gemengd', 'verhalen': 'Gemengd', 'verrassend': 'Gemengd', 'geschiedenis': 'Geschiedenis', 'geschiedenis_reizen': 'Geschiedenis', 'boeken_taal': 'Kunst & cultuur', 'cultuur': 'Kunst & cultuur', 'film_tv_strips': 'Kunst & cultuur', 'kunst_geld': 'Kunst & cultuur', 'muziek_instrumenten': 'Kunst & cultuur', 'popcultuur': 'Kunst & cultuur', 'muziek': 'Kunst & cultuur', 'films_en_series': 'Kunst & cultuur', 'boeken_en_literatuur': 'Kunst & cultuur', 'taal': 'Kunst & cultuur', 'filosofie_psychologie_en_relig': 'Kunst & cultuur', 'kunst_en_cultuur': 'Kunst & cultuur', 'popmuziek': 'Kunst & cultuur', 'lichaam': 'Lichaam', 'biologie_gezondheid': 'Lichaam', 'natuur_wetenschap': 'Natuur & wetenschap', 'planten': 'Natuur & wetenschap', 'weer_zee': 'Natuur & wetenschap', 'scheikunde': 'Natuur & wetenschap', 'wiskunde': 'Natuur & wetenschap', 'milieu_en_duurzaamheid': 'Natuur & wetenschap', 'nieuws': 'Nieuws & politiek', 'politiek_en_recht': 'Nieuws & politiek', 'mensenrecords': 'Records', 'records_en_vergelijkingen': 'Records', 'ruimtevaart': 'Ruimte', 'sterrenkunde_ruimte': 'Ruimte', 'spellen_speelgoed': 'Spellen', 'spellen_en_speelgoed': 'Spellen', 'sport': 'Sport', 'olympische_spelen_wk': 'Sport', 'computers_games': 'Technologie', 'merken_uitvindingen': 'Technologie', 'technologie': 'Technologie', 'wereld_techniek': 'Technologie', 'landbouw_en_industrie': 'Technologie', 'vervoer': 'Vervoer', 'verkeer_vervoer': 'Vervoer', 'schepen_zeevaart': 'Vervoer'}  # zelfde indeling als CATEGORIES in js/keuren.js
REGELS = ["eenvoudig", "verhouding", "onderwerpen", "kernwoord", "jaartal", "begrip", "veroudert", "topvraag", "engels"]


def onderwerp(stem: str) -> str:
    t = re.sub(r"^(oud_\d+|nieuw)_", "", stem)
    t = re.sub(r"^nieuws_(?:week_)?\d+_\d+$", "nieuws", t)
    return re.sub(r"_\d+$", "", t)


def laad():
    terms = [b.get("term", "") for b in json.loads((ROOT / "feiten" / "begrippen.json").read_text(encoding="utf-8")).get("begrippen", [])]
    term_re = re.compile(r"(?<![\w])(" + "|".join(re.escape(t) for t in terms if t) + r")(?![\w])", re.I) if terms else None
    vragen = []
    for pad in sorted(KANDIDATEN.glob("*.json")):
        data = json.loads(pad.read_text(encoding="utf-8"))
        lijst = data if isinstance(data, list) else data.get("questions", [])
        for q in lijst:
            k = q.get("keuring") or {}
            e = k.get("eigenaar") or {}
            if e.get("stap") != "klaar" or e.get("oordeel") == "afgekeurd" or type(q.get("answer")) is not int:
                continue
            tekst = q.get("question_nl") or q.get("question_en") or ""
            gem = float((k.get("spelers") or {}).get("gem") or 0)
            rating = {"oke": 3, "goed": 4, "fantastisch": 5}.get(e.get("oordeel"), 0)
            jaar = (str(q.get("unit", "")).strip().lower() in ("jaar", "year", "jaartal")
                    or re.match(r"^in (welk|what) (jaar|year)", tekst, re.I)) and 1000 <= q["answer"] <= 2100
            vragen.append({
                "key": f"{pad.stem}/{q['id']}", "a": q["answer"], "unit": q.get("unit", ""), "nl": tekst,
                "en": q.get("question_en", ""), "cat": q.get("category") or onderwerp(pad.stem),
                "thema": onderwerp(pad.stem), "gem": gem, "eigenaar": e.get("oordeel", ""),
                "punten": rating + int(k.get("plezier") or 0) + gem, "top": rating >= 4 or gem >= 3.5,
                "jaar": bool(jaar), "veroudert": bool(q.get("veroudert")),
                "kent": float((k.get("spelers") or {}).get("kent") or 0), "alleen_nl": bool(k.get("alleen_nl") or q.get("alleen_nl")),
                "begrip": bool(q.get("uitleg_of_foto") or q.get("begrip") or (term_re and term_re.search(tekst))),
                "woorden": {w for w in re.findall(r"[a-z]{5,}", (q.get("question_en") or "").lower()) if w not in STOP},
            })
    return vragen


def bezet():
    if not DEFINITIEF.exists():
        return set()
    rows = json.loads(DEFINITIEF.read_text(encoding="utf-8"))
    return {k for r in rows if r.get("status") == "definitief" for k in r.get("vragen", [])}


def puzzels(vragen):
    per_antwoord = {}
    for q in vragen:
        per_antwoord.setdefault(q["a"], []).append(q)
    groepen = {}
    for a in vragen:
        for b in vragen:
            if a is b:
                continue
            for op, f in OPS.items():
                if op in "+×" and a["key"] > b["key"]:
                    continue
                for c in per_antwoord.get(f(a["a"], b["a"]), []):
                    if c is a or c is b:
                        continue
                    qs = [a, b, c]
                    nums = [q["a"] for q in qs]
                    hoog = max(nums)
                    eenvoudig = hoog < 20 or (op in "×÷" and 1 in nums)
                    verhouding = op in "×÷" or min(nums) * 10 >= hoog
                    themas = [t for t in (THEMA.get(q["thema"], "Gemengd") for q in qs) if t != "Gemengd"]
                    check = {
                        "eenvoudig": not eenvoudig, "verhouding": verhouding,
                        "onderwerpen": len({q["cat"] for q in qs}) == 3 and len(set(themas)) == len(themas),
                        "kernwoord": not any(qs[i]["woorden"] & qs[j]["woorden"] for i in range(3) for j in range(i + 1, 3)),
                        "jaartal": sum(q["jaar"] for q in qs) <= 1, "begrip": sum(q["begrip"] for q in qs) <= 1,
                        "veroudert": not any(q["veroudert"] for q in qs), "topvraag": any(q["top"] for q in qs),
                        # Geen vragen die alleen in het Nederlands werken (eigenaar, 19-12-2026).
                        "engels": not any(q["alleen_nl"] for q in qs),
                    }
                    score = round(sum(q["punten"] for q in qs)) + (5 if check["onderwerpen"] else 0) + (5 if verhouding and not eenvoudig else 0)
                    sleutel = f"puzzel:{a['key']}|{op}|{b['key']}|{c['key']}"
                    gid = "|".join(sorted(q["key"] for q in qs)) + ("+" if op in "+−" else "×")
                    g = groepen.setdefault(gid, {"qs": qs, "score": score, "check": check, "vormen": []})
                    g["vormen"].append({"sleutel": sleutel, "som": f"{a['a']} {op} {b['a']} = {c['a']}", "op": op})
    return sorted(groepen.values(), key=lambda g: -g["score"])


def toon(g):
    ok = all(g["check"].values())
    fout = [r for r in REGELS if not g["check"][r]]
    print(f"\n{g['vormen'][0]['som']:<26} score {g['score']}{'' if ok else '  ✗ ' + ', '.join(fout)}")
    for v in g["vormen"]:
        print(f"   {v['sleutel']}")
    for q in g["qs"]:
        print(f"   - {q['a']:>7} {q['unit']:<14} {q['nl']}  [{q['cat']} · eig {q['eigenaar'] or '-'} · spel {q['gem']:.1f} · kent {q['kent']:.1f}{' · alleen NL' if q['alleen_nl'] else ''}]")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--top", type=int, default=40)
    ap.add_argument("--op")
    ap.add_argument("--met", help="vraagsleutel of woord in de vraag")
    ap.add_argument("--alles", action="store_true", help="ook puzzels die een regel breken")
    ap.add_argument("--json")
    ap.add_argument("--controleer", action="store_true")
    args = ap.parse_args()

    vragen = laad()
    vrij = [q for q in vragen if q["key"] not in bezet()]
    groepen = puzzels(vrij)
    if args.controleer:
        data = json.loads(VOORSTEL.read_text(encoding="utf-8")) if VOORSTEL.exists() else {"puzzels": []}
        # Een voorstel met "vervangt" mag de vragen van die ene definitieve puzzel hergebruiken.
        rows = json.loads(DEFINITIEF.read_text(encoding="utf-8")) if DEFINITIEF.exists() else []
        definitief = {r["sleutel"]: set(r["vragen"]) for r in rows if r.get("status") == "definitief"}
        sleutels = {v["sleutel"]: g for g in puzzels(vragen) for v in g["vormen"]}
        gebruikt, fouten = set(), 0
        for p in data.get("puzzels", []):
            g = sleutels.get(p.get("sleutel"))
            oud = p.get("vervangt")
            bezet_nu = set().union(*[v for k, v in definitief.items() if k != oud]) if definitief else set()
            if g and g["qs"] and {q["key"] for q in g["qs"]} & bezet_nu:
                g = None
            if oud and oud not in definitief:
                g = None
            reden = ("past niet (vraag niet definitief/bezet, som klopt niet of te vervangen puzzel bestaat niet)" if not g
                     else "breekt regel: " + ", ".join(r for r in REGELS if not g["check"][r]) if not all(g["check"].values())
                     else "vraag dubbel in voorstel" if gebruikt & {q["key"] for q in g["qs"]} else "")
            if g:
                gebruikt |= {q["key"] for q in g["qs"]}
            if reden:
                fouten += 1
                print(f"FOUT {p.get('sleutel')}: {reden}")
        print(f"{len(data.get('puzzels', []))} voorstellen, {fouten} fout.")
        return 1 if fouten else 0
    if not args.alles:
        groepen = [g for g in groepen if all(g["check"].values())]
    if args.op:
        groepen = [g for g in groepen if any(v["op"] == args.op for v in g["vormen"])]
    if args.met:
        m = args.met.lower()
        groepen = [g for g in groepen if any(q["key"] == args.met or m in q["nl"].lower() or m in q["en"].lower() for q in g["qs"])]
    if args.json:
        Path(args.json).write_text(json.dumps([{**g, "qs": [{k: v for k, v in q.items() if k != "woorden"} for q in g["qs"]]}
                                                for g in groepen], ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"{len(groepen)} puzzels naar {args.json}")
        return 0
    print(f"{len(vrij)} vrije definitieve vragen, {len(groepen)} puzzels (drietallen).")
    for g in groepen[:args.top]:
        toon(g)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
