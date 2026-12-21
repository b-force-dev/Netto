#!/usr/bin/env python3
"""Verwerk beoordelingen van keuren.html in feiten/kandidaten/*.json.

Gebruik: python tools/pas_beoordelingen_toe.py netto-beoordelingen-2026-12-15.json [--droog]

afgekeurd  -> keuring.oordeel = afgekeurd
oke        -> goedgekeurd, plezier 3
goed       -> goedgekeurd, plezier 4
fantastisch-> goedgekeurd, plezier 5
opmerking  -> alleen opmerking en labels, oordeel blijft zoals het was
Labels foto/stippellijn zetten uitleg_of_foto aan, alleen_nl zet alleen_nl aan; alle labels komen in keuring.eigenaar.labels.
Het oordeel van de eigenaar wint altijd van dat van het model; het oude
modeloordeel blijft bewaard in keuring.model_oordeel.

Route in de vragenbank: labels stippellijn, te_lang, herformuleren,
eenheid_weg, onduidelijk en bron, of een opmerking, betekenen "Claude past
aan". Elke vraag die de eigenaar bekeken heeft (stap "fix") krijgt een review
van Claude: keuring.claude_mening = {oordeel: goed|twijfel|afkeuren, eens,
tekst, op, voor}. Bij een tekstwijziging ook keuring.aangepast_op,
keuring.aanpassing en vorige_vraag. Dat doet tools/zet_claude_mening.py; gewoon
goedgekeurde vragen gaan daar vanzelf door. Daarna staat de vraag in
keuren.html in "Final selection" en
maakt de eigenaar hem definitief (stap "klaar" -> keuring.definitief = true).
Agents die twijfelen zetten keuring.twijfel = "<reden>".
"""
from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))  # werkt ook met python -I
import controleer_puzzels_definitief as puzzels  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DIR = ROOT / "feiten" / "kandidaten"
PLEZIER = {"oke": 3, "goed": 4, "fantastisch": 5}
DEFINITIEF = "✅ definitief"


def tijd(op) -> datetime:
    """ISO-tijd uit een export of bestand ('...Z', '+00:00', met of zonder fracties); leeg = heel oud."""
    try:
        t = datetime.fromisoformat(str(op).replace("Z", "+00:00"))
        return t if t.tzinfo else t.replace(tzinfo=timezone.utc)
    except ValueError:
        return datetime.min.replace(tzinfo=timezone.utc)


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


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("export")
    ap.add_argument("--droog", action="store_true", help="alleen tonen, niets schrijven")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    items = json.loads(Path(args.export).read_text(encoding="utf-8"))["beoordelingen"]
    per_file: dict[str, list[dict]] = {}
    puzzelregels = []
    for it in items:
        if it["vraag_id"].startswith("puzzel:"):
            puzzelregels.append(it)
            continue
        stem, _, qid = it["vraag_id"].partition("/")
        per_file.setdefault(stem, []).append({**it, "id": qid})

    if puzzelregels:
        vragen = puzzels.vragenbank()
        rows = {r["sleutel"]: r for r in json.loads(puzzels.BESTAND.read_text(encoding="utf-8"))}
        for it in puzzelregels:
            key = it["vraag_id"]
            ids, teken = puzzels.ontleed(key)
            if it["oordeel"] == "afgekeurd":
                status = "afgekeurd"
            elif it["oordeel"] == "goed" and (it.get("opmerking") or "").startswith(DEFINITIEF):
                status = "definitief"
            else:
                raise ValueError(f"Onbekend puzzeloordeel bij {key}")
            oud = rows.get(key)
            if oud and oud.get("status") != status and tijd(oud.get("op")) > tijd(it.get("op")):
                # Nieuwer oordeel in het bestand (bijv. later afgekeurd op verzoek van de eigenaar,
                # terwijl de pagina een definitieve puzzel niet meer kan afkeuren): niet terugzetten.
                print(f"  overgeslagen (bestand is nieuwer): {key}")
                continue
            rows[key] = {"sleutel": key, "vragen": ids, "operator": teken,
                         "calculation": puzzels.berekening(ids, teken, vragen),
                         "op": it.get("op") or "", "status": status}
        print(f"{len(puzzelregels)} puzzeloordelen")
        if not args.droog:
            save(puzzels.BESTAND, [rows[k] for k in sorted(rows)], False)

    changed = missing = 0
    for stem, its in sorted(per_file.items()):
        path = DIR / f"{stem}.json"
        if not path.exists():
            print(f"ONTBREEKT: {path.name}")
            missing += len(its)
            continue
        data, questions, crlf = load(path)
        by_id = {q["id"]: q for q in questions}
        for it in its:
            q = by_id.get(it["id"])
            if not q:
                print(f"ONTBREEKT: {stem}/{it['id']}")
                missing += 1
                continue
            k = q.setdefault("keuring", {})
            if it["oordeel"] != "opmerking":  # alleen opmerking/labels: oordeel blijft
                k.setdefault("model_oordeel", {"oordeel": k.get("oordeel"), "plezier": k.get("plezier")})
                k["oordeel"] = "afgekeurd" if it["oordeel"] == "afgekeurd" else "goedgekeurd"
                if it["oordeel"] in PLEZIER:
                    k["plezier"] = PLEZIER[it["oordeel"]]
            opmerking = it.get("opmerking") or ""
            if opmerking.startswith(DEFINITIEF):  # merkteken van keuren.html, geen echte opmerking
                opmerking = ""
            had_nl = "alleen_nl" in (k.get("eigenaar") or {}).get("labels", [])
            k["eigenaar"] = {"oordeel": it["oordeel"], "opmerking": opmerking, "op": (it.get("op") or "")[:10]}
            if it.get("stap"):  # todo, fix (bij Claude), herkeur (final selection), klaar (definitief), af
                k["eigenaar"]["stap"] = it["stap"]
                k["definitief"] = it["stap"] == "klaar"
            if it.get("gok") is not None:
                k["eigenaar"]["gok"] = it["gok"]
            labels = it.get("labels") or []
            if labels:
                k["eigenaar"]["labels"] = labels
            if {"foto", "stippellijn"} & set(labels):
                q["uitleg_of_foto"] = True
            if "alleen_nl" in labels:
                q["alleen_nl"] = True
            elif had_nl:  # de eigenaar zette het aan en haalde het weer weg
                q.pop("alleen_nl", None)
            changed += 1
            print(f"{it['oordeel']:>11}  {stem}/{it['id']}")
        if not args.droog:
            save(path, data, crlf)
    print(f"\n{changed} verwerkt, {missing} niet gevonden{' (droog, niets geschreven)' if args.droog else ''}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
