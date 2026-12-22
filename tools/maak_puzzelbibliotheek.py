#!/usr/bin/env python3
"""Zet de definitieve puzzels (puzzels/definitief.json) in de Puzzles-modus.

Gebruik: python tools/maak_puzzelbibliotheek.py
Schrijft data/netto_puzzels_definitief.js. Dat bestand vervangt in de pagina
de oude bibliotheek, de reserve en de oefenpuzzels.

Volgorde: puzzels met hetzelfde soort vraag (fruit wegen, de blauwe vinvis,
de Mona Lisa, ...) komen niet vlak na elkaar. Staat zo'n onderwerp twee keer
in één puzzel, dan meldt het script dat (de puzzel blijft staan: de eigenaar
heeft hem goedgekeurd).
"""
from __future__ import annotations

import collections
import json
import re
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UIT = ROOT / "data" / "netto_puzzels_definitief.js"
BEGRIPPEN = ROOT / "data" / "netto_begrippen.js"

# Onderwerpen die een speler als "weer zo'n vraag" voelt. Sterk = niet vlak na elkaar.
ONDERWERPEN = {
    "fruit_groente": r"aardbei|watermeloen|\bui\b|pompoen|kers|perzik|zaad|appel|citroen",
    "vinvis": r"vinvis|\bwalvis\b",
    "mona_lisa": r"mona lisa",
    "christus": r"christus",
    "a380": r"a380",
    "pinguin": r"pingu",
    "struisvogel": r"struisvogel",
    "hond": r"\bhond|pupp",
    "kat": r"\bkat\b|huiskat",
    "haai": r"haai",
    "zoet_water": r"zoete water",
    "spoetnik": r"spoetnik|sputnik",
    "metro": r"metro|subway",
    "tong": r"\btong\b",
    "lichaamsgewicht": r"lichaamsgewicht",
    "vliegtuig": r"vliegtuig|boeing|concorde|airbus",
    "duik": r"\bduik",
    "rennen": r"\brennen\b",
}
# Zwak: hetzelfde type vraag. Mag, maar liever niet direct achter elkaar.
SOORTEN = {
    "gewicht": r"hoe zwaar|\bweeg|\bwoog|\bkilo\b|kilogram|\bgram\b",
    "jaartal": r"in welk jaar",
    "snelheid": r"hoe snel|hoe hard|per uur",
    "leeftijd": r"hoe oud",
}


# Eenheid naast het invoervak: (Nederlands, Engels). Maten hier, telwoorden
# in TELWOORDEN hieronder.
EENHEDEN = {
    "meter": ("m", "m"), "centimeter": ("cm", "cm"), "millimeter": ("mm", "mm"),
    "kilometer": ("km", "km"), "gram": ("g", "g"), "kilogram": ("kg", "kg"),
    "ton": ("ton", "tonnes"), "liter": ("liter", "litres"), "kubieke meter": ("m³", "m³"),
    "kilometer per uur": ("km/u", "km/h"), "procent": ("%", "%"),
    "seconden": ("sec", "sec"), "minuten": ("min", "min"), "uur": ("uur", "hours"),
    "dagen": ("dagen", "days"), "jaar": ("jaar", "years"), "dollar": ("dollar", "dollars"),
    "slagen per minuut": ("slagen/min", "beats/min"), "keer eigen gewicht": ("keer", "times"),
    "miljard zenuwcellen": ("miljard", "billion"),
    "dollarcent": ("cent", "cents"), "km/u": ("km/u", "km/h"), "keer": ("keer", "times"),
    "keer per jaar": ("keer", "times"),
}


# Telvragen: het getelde woord, zodat ook die vragen een eenheid in het vak hebben.
TELWOORDEN = {
    "letters": ("letters", "letters"), "regels": ("regels", "lines"), "cijfers": ("cijfers", "clues"),
    "lanen": ("lanen", "avenues"), "treden": ("treden", "steps"), "traptreden": ("treden", "steps"),
    "satellieten": ("satellieten", "satellites"), "zetten": ("zetten", "moves"),
    "vliegtuigen": ("vliegtuigen", "aircraft"), "pokémon": ("Pokémon", "Pokémon"),
    "exemplaren": ("exemplaren", "copies"), "mieren en termieten": ("insecten", "insects"),
    "groeven": ("groeven", "grooves"), "eigendommen": ("eigendommen", "properties"),
    "gevangenen": ("gevangenen", "prisoners"), "toetsen": ("toetsen", "keys"),
    "astronauten": ("mensen", "people"), "personen": ("mensen", "people"), "poten": ("poten", "legs"),
    "wielen": ("wielen", "wheels"), "eilanden": ("eilanden", "islands"),
    "verdiepingen": ("verdiepingen", "floors"), "kaarten": ("kaarten", "cards"),
    "stations": ("stations", "stations"), "spieren": ("spieren", "muscles"),
    "spiegels": ("spiegels", "mirrors"), "bolletjes": ("bolletjes", "scoops"),
    "per seconde": ("flitsen", "flashes"), "puppy's": ("puppy's", "puppies"), "ogen": ("ogen", "eyes"),
    "bijensteken": ("steken", "stings"), "apostelen": ("apostelen", "apostles"),
    "ribben": ("ribben", "ribs"), "doelpunten": ("doelpunten", "goals"), "kamers": ("kamers", "rooms"),
    "ingangen": ("ingangen", "entrances"), "glaspanelen": ("panelen", "panes"),
    "kinderen": ("kinderen", "children"), "bitcoins": ("bitcoins", "bitcoins"),
    "uitgevers": ("uitgevers", "publishers"), "kittens": ("kittens", "kittens"),
    "passen": ("passen", "strides"), "mensen": ("mensen", "people"), "woorden": ("woorden", "words"),
    "baby’s": ("baby’s", "babies"), "pixels": ("pixels", "pixels"), "tekens": ("tekens", "characters"),
    "honden": ("honden", "dogs"), "deuren": ("deuren", "doors"), "ballonnen": ("ballonnen", "balloons"),
    "aardes": ("aardes", "Earths"),
}


def eenheid_voor(q: dict):
    """(nl, en) voor het invoervak. Elke vraag krijgt er een."""
    if re.match(r"\s*in welk jaar", q["question_nl"], re.I):
        return ("jaartal", "year")
    sleutel = (q.get("unit") or "").strip().lower()
    gevonden = EENHEDEN.get(sleutel) or TELWOORDEN.get(sleutel)
    if not gevonden:
        print(f"LET OP: geen eenheid bekend voor '{q.get('unit')}' ({q['question_nl']}); voeg toe aan EENHEDEN of TELWOORDEN")
    return gevonden


def laad_vragen() -> dict:
    vragen = {}
    for pad in sorted((ROOT / "feiten" / "kandidaten").glob("*.json")):
        data = json.loads(pad.read_text(encoding="utf-8"))
        qs = data if isinstance(data, list) else data.get("questions", [])
        for q in qs:
            vragen[f"{pad.stem}/{q['id']}"] = q
    return vragen


def labels(tekst: str, tabel: dict) -> set:
    t = tekst.lower()
    return {naam for naam, patroon in tabel.items() if re.search(patroon, t)}


def niveau(antwoorden: list[int], teken: str) -> str:
    hoogste = max(antwoorden)
    if hoogste <= 100 and teken in "+−":
        return "easy"
    if hoogste <= 1000 and teken in "+−×":
        return "intermediate"
    if hoogste <= 100000:
        return "hard"
    return "extremely-hard"


def kosten(p: dict, vorige: list[dict]) -> int:
    """Hoe erg is het om p na deze puzzels te zetten (laatste eerst)?"""
    totaal = 0
    for afstand, q in enumerate(vorige[:4], 1):
        gewicht = 5 - afstand
        totaal += 100 * gewicht * len(p["_sterk"] & q["_sterk"])
        totaal += 5 * gewicht * len(p["_zwak"] & q["_zwak"])
    return totaal


def orden(puzzels: list[dict]) -> list[dict]:
    over = list(puzzels)
    volgorde: list[dict] = []
    while over:
        vorige = volgorde[::-1]
        beste = min(over, key=lambda p: (kosten(p, vorige), over.index(p)))
        over.remove(beste)
        volgorde.append(beste)
    return volgorde


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    vragen = laad_vragen()
    rijen = json.loads((ROOT / "puzzels" / "definitief.json").read_text(encoding="utf-8"))
    puzzels, review = [], {}
    for rij in rijen:
        if rij.get("status") != "definitief":
            continue
        qs = [vragen[k] for k in rij["vragen"]]
        p = {
            "id": str(uuid.uuid5(uuid.NAMESPACE_URL, rij["sleutel"])),
            "operator": rij["operator"],
            "categories": [q.get("category") or "" for q in qs],
            "calculation": rij["calculation"],
            "question_ids": rij["vragen"],
            "edition": "definitief",
            "difficulty": niveau([int(q["answer"]) for q in qs], rij["operator"]),
            "_sterk": set(), "_zwak": set(),
        }
        dubbel = collections.Counter()
        for i, q in enumerate(qs, 1):
            en = q.get("question_en") or q["question_nl"]
            p[f"q{i}_label"] = en
            p[f"q{i}_label_nl"] = q["question_nl"]
            p[f"q{i}_answer"] = int(q["answer"])
            sterk = labels(q["question_nl"] + " " + en, ONDERWERPEN)
            dubbel.update(sterk)
            p["_sterk"] |= sterk
            p["_zwak"] |= labels(q["question_nl"] + " " + en, SOORTEN)
            review[en] = {"id": rij["vragen"][i - 1], "original": q["question_nl"],
                          "bron": q.get("source_url") or "", "uitleg": q.get("explanation_nl") or "",
                          "uitleg_en": q.get("explanation_en") or ""}
            eenheid = eenheid_voor(q)
            if eenheid:
                review[en]["unit"], review[en]["unit_nl"] = eenheid[1], eenheid[0]
        for onderwerp, n in dubbel.items():
            if n > 1:
                print(f"LET OP: {rij['calculation']} heeft {n}x '{onderwerp}' in één puzzel")
        puzzels.append(p)

    # De speler kiest eerst een niveau, dus orden binnen elk niveau.
    niveaus = ["easy", "intermediate", "hard", "extremely-hard"]
    puzzels = [p for nv in niveaus for p in orden([q for q in puzzels if q["difficulty"] == nv])]
    for n, p in enumerate(puzzels, 1):
        p["number"] = n
        p["name"] = f"Puzzle #{n}"
        del p["_sterk"], p["_zwak"]

    js = (
        "// Gegenereerd door tools/maak_puzzelbibliotheek.py uit puzzels/definitief.json.\n"
        "// Vervangt de oude bibliotheek, reserve en oefenpuzzels in de Puzzles-modus.\n"
        "(function () {\n"
        f"  const PUZZELS = {json.dumps(puzzels, ensure_ascii=False)};\n"
        f"  const REVIEW = {json.dumps(review, ensure_ascii=False)};\n"
        "  const data = window.NETTO_REBUILT_PUZZLES = window.NETTO_REBUILT_PUZZLES || {};\n"
        "  const fotos = window.NETTO_FOTOS || {};\n"
        "  // Foto: de eerste vraag van de puzzel die in de fotobank staat.\n"
        "  PUZZELS.forEach(p => {\n"
        "    for (let i = 1; i <= 3; i++) {\n"
        "      const foto = fotos[p['q' + i + '_label_nl']];\n"
        "      if (foto && foto.url) { p.photo = { ...foto, vraag: i }; break; }\n"
        "    }\n"
        "  });\n"
        "  data.library = PUZZELS;\n"
        "  data.reserve = [];\n"
        "  data.library_review = Object.assign(data.library_review || {}, REVIEW);\n"
        "  window.NETTO_PRACTICE_PUZZLES = [];\n"
        "})();\n"
    )
    UIT.write_text(js, encoding="utf-8")
    tel = collections.Counter(p["difficulty"] for p in puzzels)
    print(f"{len(puzzels)} puzzels -> {UIT.relative_to(ROOT)} {dict(tel)}")

    # Stippellijnen: dezelfde begrippen als de Vragenbank (feiten/begrippen.json).
    begrippen = json.loads((ROOT / "feiten" / "begrippen.json").read_text(encoding="utf-8"))["begrippen"]
    begrippen = [{k: b[k] for k in ("term", "aliassen", "nl", "en") if b.get(k)} for b in begrippen
                 if b.get("term") and b.get("nl") and b.get("en")]
    BEGRIPPEN.write_text(
        "// Gegenereerd door tools/maak_puzzelbibliotheek.py uit feiten/begrippen.json.\n"
        f"window.NETTO_BEGRIPPEN = {json.dumps(begrippen, ensure_ascii=False)};\n", encoding="utf-8")
    print(f"{len(begrippen)} begrippen -> {BEGRIPPEN.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
