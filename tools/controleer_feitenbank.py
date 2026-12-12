"""Controleer de structuur en inhoudelijke uitsluitingen van de feitenbank."""
import json
import re
import sys
import unicodedata
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "feiten" / "feitenbank.json"
REQUIRED = {
    "id", "vraag_en", "vraag_nl", "antwoord", "eenheid", "categorie",
    "sterkte", "bron_url", "peildatum", "notitie",
}
FORBIDDEN = re.compile(
    r"\b(?:age of (?:the )?(?:earth|sun|universe)|(?:leeftijd|ouderdom) van "
    r"(?:de )?(?:aarde|zon|het heelal|het universum)|dinosaurs?|dinosaurussen?|"
    r"dinosaurus(?:sen)?|evolution(?:ary)? timeline|evolutietijdlijn|"
    r"(?:\d[\d,. ]*|millions?|billions?|miljoenen?|miljarden?)\s*"
    r"(?:of\s+)?(?:years?|jaar))\b",
    re.IGNORECASE,
)


def key(value):
    value = unicodedata.normalize("NFKC", value)
    return re.sub(r"\s+", " ", value.strip()).casefold()


def fail(message):
    print(f"FOUT: {message}", file=sys.stderr)
    return 1


def main():
    try:
        document = json.loads(BANK.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        return fail(f"kan {BANK.relative_to(ROOT)} niet lezen: {exc}")
    if not isinstance(document, dict) or document.get("schema_version") != 1:
        return fail("schema_version moet 1 zijn")
    facts = document.get("feiten")
    if not isinstance(facts, list):
        return fail("feiten moet een lijst zijn")

    ids, questions_en, questions_nl = set(), set(), set()
    errors = []
    for index, fact in enumerate(facts, 1):
        label = f"feit #{index}"
        if not isinstance(fact, dict):
            errors.append(f"{label}: moet een object zijn")
            continue
        missing = REQUIRED - fact.keys()
        extra = fact.keys() - REQUIRED
        if missing:
            errors.append(f"{label}: ontbreekt {', '.join(sorted(missing))}")
        if extra:
            errors.append(f"{label}: onbekende velden {', '.join(sorted(extra))}")
        for field in REQUIRED - {"antwoord", "peildatum"}:
            if field in fact and (not isinstance(fact[field], str) or not fact[field].strip()):
                errors.append(f"{label}: {field} moet een niet-lege tekst zijn")
        if isinstance(fact.get("antwoord"), bool) or not isinstance(fact.get("antwoord"), int):
            errors.append(f"{label}: antwoord moet een heel getal zijn")
        if fact.get("sterkte") not in {"sterk", "normaal"}:
            errors.append(f"{label}: sterkte moet sterk of normaal zijn")
        for field, seen in (("id", ids), ("vraag_en", questions_en), ("vraag_nl", questions_nl)):
            value = fact.get(field)
            if isinstance(value, str) and value.strip():
                normalized = key(value)
                if normalized in seen:
                    errors.append(f"{label}: dubbele {field}: {value}")
                seen.add(normalized)
        url = fact.get("bron_url")
        if isinstance(url, str):
            parsed = urlparse(url)
            if parsed.scheme not in {"http", "https"} or not parsed.netloc:
                errors.append(f"{label}: bron_url moet een volledige http(s)-URL zijn")
        checked = fact.get("peildatum")
        try:
            date.fromisoformat(checked)
        except (TypeError, ValueError):
            errors.append(f"{label}: peildatum moet ISO-datum YYYY-MM-DD zijn")
        if any(
            FORBIDDEN.search(fact.get(field, ""))
            for field in ("vraag_en", "vraag_nl", "notitie")
            if isinstance(fact.get(field, ""), str)
        ):
            errors.append(f"{label}: onderwerp valt onder het geloofsfilter")

    # Exacte vraagoverlap met gepubliceerde en gekozen legendary-rondes.
    legendary = set()
    for filename in ("selectie.json", "selectie_ronde2.json"):
        path = ROOT / "puzzels" / "legendary" / filename
        try:
            rounds = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as exc:
            errors.append(f"kan {path.relative_to(ROOT)} niet lezen: {exc}")
            continue
        for puzzle in rounds.get("puzzles", []):
            for question in puzzle.get("questions", []):
                for field in ("question_en", "question_nl"):
                    if question.get(field):
                        legendary.add(key(question[field]))
    for field, seen in (("vraag_en", questions_en), ("vraag_nl", questions_nl)):
        overlap = seen & legendary
        if overlap:
            errors.append(f"{len(overlap)} vraag/vragen overlappen exact met legendary-rondes ({field})")

    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"OK: {len(facts)} feiten gecontroleerd; velden, antwoorden, uniciteit, bronlinks, datums en geloofsfilter geldig.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
