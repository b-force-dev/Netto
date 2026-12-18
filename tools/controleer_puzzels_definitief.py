"""Controleer de structuur en de actuele geldigheid van puzzeloordelen."""
import json
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BESTAND = ROOT / "puzzels" / "definitief.json"


def vragenbank():
    vragen = {}
    for pad in (ROOT / "feiten" / "kandidaten").glob("*.json"):
        data = json.loads(pad.read_text(encoding="utf-8"))
        lijst = data if isinstance(data, list) else data.get("questions") or next(
            v for v in data.values() if isinstance(v, list))
        for q in lijst:
            vragen[f"{pad.stem}/{q['id']}"] = q
    return vragen


def ontleed(sleutel):
    if not isinstance(sleutel, str) or not sleutel.startswith("puzzel:"):
        raise ValueError("ongeldige puzzelsleutel")
    a, teken, b, c = sleutel[7:].split("|")
    if (teken not in ("+", "−", "×", "÷") or len({a, b, c}) != 3
            or any(not all(k.partition("/")) for k in (a, b, c))
            or (teken in ("+", "×") and a > b)):
        raise ValueError(f"ongeldige puzzelsleutel {sleutel}")
    return [a, b, c], teken


def berekening(ids, teken, vragen):
    a, b, c = [vragen.get(k, {}).get("answer", "?") for k in ids]
    return f"{a} {teken} {b} = {c}"


def reden(ids, teken, vragen):
    for k in ids:
        if k not in vragen:
            return f"verdwenen vraag {k}"
        eigenaar = vragen[k].get("keuring", {}).get("eigenaar") or {}
        if eigenaar.get("stap") != "klaar" or eigenaar.get("oordeel") == "afgekeurd":
            return f"niet meer definitief {k}"
    a, b, c = [vragen[k].get("answer") for k in ids]
    if not all(type(n) is int and abs(n) < 2**53 for n in (a, b, c)):
        return "geen veilig geheel getal"
    if not {"+": a+b == c, "−": a-b == c, "×": a*b == c, "÷": b != 0 and a == b*c}[teken]:
        return "som klopt niet meer"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        vragen = vragenbank()
        rows = json.loads(BESTAND.read_text(encoding="utf-8"))
        if not isinstance(rows, list):
            raise ValueError("lijst verwacht")
        gezien = set()
        definitief = []
        bezet = set()
        ongeldig = 0
        for row in rows:
            key = row["sleutel"]
            ids, teken = ontleed(key)
            if (key in gezien or ids != row["vragen"] or teken != row["operator"]
                    or row["status"] not in ("definitief", "afgekeurd")
                    or not isinstance(row["calculation"], str) or not isinstance(row["op"], str)):
                raise ValueError(f"onjuiste of dubbele rij {key}")
            gezien.add(key)
            if row["status"] == "definitief":
                tijd = datetime.fromisoformat(row["op"].replace("Z", "+00:00")).timestamp()
                definitief.append((-tijd, key, ids, teken))
        for _, key, ids, teken in sorted(definitief):
            fout = reden(ids, teken, vragen)
            if not fout and bezet.intersection(ids):
                fout = "vraag al gebruikt in een nieuwere puzzel"
            if fout:
                ongeldig += 1
                print(f"ONGELDIG {key} — {fout}")
            else:
                bezet.update(ids)
        print(f"{len(rows)} puzzeloordelen, {ongeldig} ongeldig.")
    except (ValueError, KeyError, TypeError, OSError) as exc:
        print(f"FOUT: {exc}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
